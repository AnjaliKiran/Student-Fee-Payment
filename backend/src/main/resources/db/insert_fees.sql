INSERT INTO Students (student_id, roll_number, first_name, last_name, email)
SELECT 1, 'MT2026001', 'Anjali', 'Kiran', 'anjalikiran1729@gmail.com'
WHERE NOT EXISTS (SELECT 1 FROM Students WHERE student_id = 1);

INSERT INTO Students (student_id, roll_number, first_name, last_name, email)
SELECT 2, 'MT2026002', 'Ayush', 'Raj', 'rajayush0751@gmail.com'
WHERE NOT EXISTS (SELECT 1 FROM Students WHERE student_id = 2);

INSERT INTO Bills (id, description, amount, bill_date, deadline)
SELECT 101, 'Semester tuition', 65000.00, CURRENT_DATE, DATEADD('DAY', 21, CURRENT_DATE)
WHERE NOT EXISTS (SELECT 1 FROM Bills WHERE id = 101);

INSERT INTO Bills (id, description, amount, bill_date, deadline)
SELECT 102, 'Hostel accommodation', 18500.00, CURRENT_DATE, DATEADD('DAY', 35, CURRENT_DATE)
WHERE NOT EXISTS (SELECT 1 FROM Bills WHERE id = 102);

INSERT INTO Bills (id, description, amount, bill_date, deadline)
SELECT 103, 'Laboratory fee', 7500.00, DATEADD('DAY', -28, CURRENT_DATE),
    DATEADD('DAY', -7, CURRENT_DATE)
WHERE NOT EXISTS (SELECT 1 FROM Bills WHERE id = 103);

INSERT INTO Bills (id, description, amount, bill_date, deadline)
SELECT 104, 'Semester tuition', 48500.00, CURRENT_DATE, DATEADD('DAY', 21, CURRENT_DATE)
WHERE NOT EXISTS (SELECT 1 FROM Bills WHERE id = 104);

INSERT INTO Student_Bills (student_id, bill_id)
SELECT 1, 101 WHERE NOT EXISTS (SELECT 1 FROM Student_Bills WHERE student_id = 1 AND bill_id = 101);
INSERT INTO Student_Bills (student_id, bill_id)
SELECT 1, 102 WHERE NOT EXISTS (SELECT 1 FROM Student_Bills WHERE student_id = 1 AND bill_id = 102);
INSERT INTO Student_Bills (student_id, bill_id)
SELECT 1, 103 WHERE NOT EXISTS (SELECT 1 FROM Student_Bills WHERE student_id = 1 AND bill_id = 103);
INSERT INTO Student_Bills (student_id, bill_id)
SELECT 2, 104 WHERE NOT EXISTS (SELECT 1 FROM Student_Bills WHERE student_id = 2 AND bill_id = 104);

INSERT INTO Student_Payment (student_id, bill_id, amount, description, payment_date, request_id)
SELECT 1, 101, 15000.00, 'Sample instalment', CURRENT_TIMESTAMP,
    CAST('00000000-0000-4000-8000-000000000101' AS UUID)
WHERE NOT EXISTS (SELECT 1 FROM Student_Payment
    WHERE request_id = CAST('00000000-0000-4000-8000-000000000101' AS UUID));
