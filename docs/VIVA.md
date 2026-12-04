# Individual demo walkthrough

## Normal flow

1. Sign in as Aanya Rao. The initial dataset has three bills, including a tuition
   bill for ₹65,000 with a ₹15,000 sample payment and a ₹50,000 balance.
2. Select **Pay bill** for tuition. Enter ₹10,000 and select **Record payment**.
   Show the reference and the resulting ₹40,000 balance.
3. Select the same bill and pay ₹40,000 using **Full balance**. Show the bill under
   the **Paid** filter and its three entries in **Payment history**. The other
   bills retain their own balances. On a reused database, demonstrate using
   the current balance or run with a fresh named H2 database.
4. Sign out and sign in as Rohan Shah. His separate tuition assignment starts
   at ₹48,500 and has its own payment history.
5. Sign in as the finance administrator. Open a student's bill via **Details**
   to review its recorded instalments.

## Exception flow

- Enter zero, an amount with more than two decimal places, or an amount above
  the outstanding balance. The form gives a validation message without recording
  a payment. The server separately validates every request.
- Open the same outstanding bill in two tabs. Fully pay in one tab, then submit
  an instalment from the older tab. The API returns HTTP 409 with the current
  billing conflict. Refresh before attempting another payment.
- As a student, request another student's bill via the payment API using the
  current session and CSRF header. The API returns HTTP 404. Requesting an
  admin endpoint returns HTTP 403. A request with no session to a protected
  read endpoint returns HTTP 401.

## Google OAuth and RBAC

Follow the README setup, then use **Continue with Google** with the registered
Normal User account. Show the student dashboard and its own bills. Sign out,
choose the separate Admin Google account, and show the finance ledger. Try an
unregistered Google account to show the sign-in rejection. Use accounts added
to the Google OAuth test-user list when the OAuth app is in Testing mode.

## Where to make changes

| Change | Source files |
| --- | --- |
| Add a bill field or change a relationship | `db/create_fees.sql`, `db/alter_fees.sql`, `FeeStore.java`, and bill views in `main.jsx` |
| Change payment validation or rules | `FeeService.java` and the payment form in `main.jsx` |
| Change endpoints or request/response fields | `FeeController.java`, response records in `FeeService.java` and `FeeStore.java`, and API calls in `main.jsx` |
| Change Google sign-in or role permissions | `AuthController.java`, `SecurityConfig.java`, and `application.properties` |
| Change the seed dataset | `db/insert_fees.sql` |
| Change the presentation | `main.jsx` and `styles.css` |

During the viva, trace a payment from the React form to the Spring MVC
controller, transactional service, and JDBC store. Explain how the row lock
serializes payments for a single student–bill assignment. Show how the unique
request key allows an identical retry to return its original payment and how
the outstanding amount is derived from the ledger.
