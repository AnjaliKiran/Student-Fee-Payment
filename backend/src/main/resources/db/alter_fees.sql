ALTER TABLE Bills ADD CONSTRAINT IF NOT EXISTS ck_bill_amount CHECK (amount > 0);
ALTER TABLE Bills ADD CONSTRAINT IF NOT EXISTS ck_bill_dates CHECK (deadline >= bill_date);

ALTER TABLE Student_Bills ADD CONSTRAINT IF NOT EXISTS uq_assignment UNIQUE (student_id, bill_id);
ALTER TABLE Student_Bills ADD CONSTRAINT IF NOT EXISTS fk_assignment_student
    FOREIGN KEY (student_id) REFERENCES Students (student_id);
ALTER TABLE Student_Bills ADD CONSTRAINT IF NOT EXISTS fk_assignment_bill
    FOREIGN KEY (bill_id) REFERENCES Bills (id);

ALTER TABLE Student_Payment ADD COLUMN IF NOT EXISTS request_id UUID;
ALTER TABLE Student_Payment ADD CONSTRAINT IF NOT EXISTS fk_payment_assignment
    FOREIGN KEY (student_id, bill_id) REFERENCES Student_Bills (student_id, bill_id);
ALTER TABLE Student_Payment ADD CONSTRAINT IF NOT EXISTS ck_payment_amount CHECK (amount > 0);
ALTER TABLE Student_Payment ADD CONSTRAINT IF NOT EXISTS uq_payment_request
    UNIQUE (student_id, bill_id, request_id);
CREATE INDEX IF NOT EXISTS ix_payment_timeline
    ON Student_Payment (student_id, bill_id, payment_date, id);


CREATE TABLE IF NOT EXISTS Portal_Credentials (
    email VARCHAR(320) PRIMARY KEY,
    password_hash VARCHAR(60) NOT NULL
);
