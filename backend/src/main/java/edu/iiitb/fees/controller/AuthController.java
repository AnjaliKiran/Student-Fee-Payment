package edu.iiitb.fees.controller;

import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import edu.iiitb.fees.model.Account;
import edu.iiitb.fees.service.AuthService;

@RestController
@RequestMapping("/api/auth")
class AuthController {
    private static final String OAUTH_ATTEMPT = "googleOAuthAttempt";
    private static final String GOOGLE_SIGN_IN = "googleSignIn";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AuthService service;
    private final HttpSessionSecurityContextRepository contexts;
    private final RestClient google;
    private final boolean demo;
    private final String clientId;
    private final String secret;
    private final String redirectUri;

    AuthController(AuthService service, HttpSessionSecurityContextRepository contexts, Environment environment,
                   @Value("${fees.google.client-id}") String clientId,
                   @Value("${fees.google.client-secret}") String secret,
                   @Value("${fees.google.redirect-uri}") String redirectUri) {
        this.service = service;
        this.contexts = contexts;
        this.demo = environment.acceptsProfiles(Profiles.of("demo"));
        this.clientId = clientId;
        this.secret = secret;
        this.redirectUri = redirectUri;
        var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        var requests = new JdkClientHttpRequestFactory(client);
        requests.setReadTimeout(Duration.ofSeconds(10));
        this.google = RestClient.builder().requestFactory(requests).build();
    }

    @GetMapping("/session")
    SessionView session(@AuthenticationPrincipal Account account, CsrfToken csrf, HttpServletRequest request) {
        boolean canSetPassword = account != null && googleSession(request) && !service.hasPassword(account);
        return new SessionView(account, csrf.getToken(), csrf.getHeaderName(), googleEnabled(), demo, canSetPassword);
    }

    @PostMapping("/password/login")
    Account passwordLogin(@RequestBody PasswordLogin login, HttpServletRequest request, HttpServletResponse response) {
        Account account = service.passwordAccount(login.email(), login.password());
        if (account == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "The email or password is incorrect.");
        }
        signIn(account, request, response);
        return account;
    }

    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void createPassword(@AuthenticationPrincipal Account account, @RequestBody NewPassword body,
                        HttpServletRequest request) {
        if (!googleSession(request)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Sign in with Google to set a portal password.");
        }
        if (!AuthService.validPassword(body.password())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use at least 12 characters and at most 72 UTF-8 bytes.");
        }
        if (!service.createPassword(account, body.password())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A password is already set for this account.");
        }
    }

    private static boolean googleSession(HttpServletRequest request) {
        var session = request.getSession(false);
        return session != null && Boolean.TRUE.equals(session.getAttribute(GOOGLE_SIGN_IN));
    }

    @PostMapping("/demo")
    Account demoLogin(@RequestBody DemoLogin login, HttpServletRequest request, HttpServletResponse response) {
        if (!demo) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Demo sign-in is disabled.");
        }
        if (login == null || login.email() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a demo account.");
        }
        Account account = service.demoAccount(login.email());
        if (account == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Demo account was not found.");
        }
        signIn(account, request, response);
        return account;
    }

    @GetMapping("/google")
    void googleLogin(HttpServletRequest request, HttpServletResponse response) throws Exception {
        if (!googleEnabled()) {
            redirectToPortal(response, "/?login=unavailable");
            return;
        }
        String state = randomToken();
        String verifier = randomToken();
        byte[] digest = MessageDigest.getInstance("SHA-256")
            .digest(verifier.getBytes(StandardCharsets.US_ASCII));
        request.getSession().setAttribute(OAUTH_ATTEMPT, new OAuthAttempt(state, verifier, Instant.now()));
        var uri = UriComponentsBuilder.fromUriString("https://accounts.google.com/o/oauth2/v2/auth")
            .queryParam("client_id", "{clientId}").queryParam("redirect_uri", "{redirectUri}")
            .queryParam("response_type", "code").queryParam("scope", "{scope}")
            .queryParam("state", state).queryParam("code_challenge", encode(digest))
            .queryParam("code_challenge_method", "S256").queryParam("prompt", "select_account")
            .encode().buildAndExpand(clientId, redirectUri, "openid email").toUriString();
        response.sendRedirect(uri);
    }

    @GetMapping("/google/callback")
    void googleCallback(@RequestParam(required = false) String code,
                        @RequestParam(required = false) String state,
                        HttpServletRequest request, HttpServletResponse response) {
        var session = request.getSession(false);
        OAuthAttempt attempt = null;
        if (session != null) {
            synchronized (session) {
                attempt = (OAuthAttempt) session.getAttribute(OAUTH_ATTEMPT);
                if (attempt != null && attempt.state().equals(state)) {
                    session.removeAttribute(OAUTH_ATTEMPT);
                }
            }
        }
        if (!googleEnabled() || code == null || attempt == null || !attempt.state().equals(state)
                || attempt.created().plusSeconds(300).isBefore(Instant.now())) {
            redirectToPortal(response, "/?login=failed");
            return;
        }
        Account account;
        try {
            var form = new LinkedMultiValueMap<String, String>();
            form.add("code", code);
            form.add("client_id", clientId);
            form.add("client_secret", secret);
            form.add("redirect_uri", redirectUri);
            form.add("grant_type", "authorization_code");
            form.add("code_verifier", attempt.verifier());
            var token = google.post().uri("https://oauth2.googleapis.com/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form)
                .retrieve().body(TokenResponse.class);
            if (token == null || token.accessToken() == null) {
                redirectToPortal(response, "/?login=failed");
                return;
            }
            var identity = google.get().uri("https://openidconnect.googleapis.com/v1/userinfo")
                .headers(headers -> headers.setBearerAuth(token.accessToken()))
                .retrieve().body(GoogleIdentity.class);
            account = identity == null ? null : service.googleAccount(identity.email(), identity.verified());
        } catch (RestClientException failure) {
            redirectToPortal(response, "/?login=failed");
            return;
        }
        if (account == null) {
            redirectToPortal(response, "/?login=denied");
            return;
        }
        signIn(account, request, response);
        request.getSession().setAttribute(GOOGLE_SIGN_IN, true);
        redirectToPortal(response, "/");
    }

    private static void redirectToPortal(HttpServletResponse response, String location) {
        // A relative Location keeps the browser on the origin that served the callback.
        response.setStatus(HttpServletResponse.SC_FOUND);
        response.setHeader(HttpHeaders.LOCATION, location);
    }

    private void signIn(Account account, HttpServletRequest request, HttpServletResponse response) {
        var previous = request.getSession(false);
        if (previous != null) {
            previous.invalidate();
        }
        var authentication = UsernamePasswordAuthenticationToken.authenticated(account, null,
            List.of(new SimpleGrantedAuthority("ROLE_" + account.role())));
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
    }

    private boolean googleEnabled() {
        return !clientId.isBlank() && !secret.isBlank();
    }

    private static String randomToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return encode(bytes);
    }

    private static String encode(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    record SessionView(Account account, String csrfToken, String csrfHeader, boolean googleEnabled,
                       boolean demoEnabled, boolean canSetPassword) {}
    record PasswordLogin(String email, String password) {}
    record NewPassword(String password) {}
    record DemoLogin(String email) {}
    private record OAuthAttempt(String state, String verifier, Instant created) {}
    private record TokenResponse(@JsonProperty("access_token") String accessToken) {}
    private record GoogleIdentity(String email, @JsonProperty("email_verified") boolean verified) {}
}
