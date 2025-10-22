-- Insert dummy data into the `admin` table
INSERT INTO admin (username, password)
VALUES
('admin1', 'password123'),
('admin2', 'securepass456'),
('admin3', 'mypassword789'),
('admin4', 'adminpass101'),
('admin5', 'pass2025');

-- Insert dummy data into the `products` table
INSERT INTO products (name, description, category, quantity, brand, model)
VALUES
('Laptop', 'High-performance laptop', 'Electronics', 10, 'Dell', 'XPS 15'),
('Monitor', '4K UHD monitor', 'Electronics', 20, 'Samsung', 'U28E590D'),
('Chair', 'Ergonomic office chair', 'Furniture', 15, 'Herman Miller', 'Aeron'),
('Desk', 'Adjustable standing desk', 'Furniture', 5, 'Ikea', 'Bekant'),
('Printer', 'All-in-one printer', 'Electronics', 8, 'HP', 'OfficeJet Pro 9025');

-- Insert dummy data into the `staff` table
INSERT INTO staff (netid, name, number, date_of_joining, location, office_number, is_deleted)
VALUES
('netid1', 'John Doe', '1234567890', '2020-01-01', 'MANHATTAN', '101', FALSE),
('netid2', 'Jane Smith', '0987654321', '2021-02-01', 'UNION_SQ', '102', FALSE),
('netid3', 'Alice Johnson', '1122334455', '2022-03-01', 'MANHATTAN', '103', FALSE),
('netid4', 'Bob Brown', '2233445566', '2023-04-01', 'UNION_SQ', '104', FALSE),
('netid5', 'Charlie Davis', '3344556677', '2024-05-01', 'MANHATTAN', '105', FALSE);

-- Insert dummy data into the `assets` table
INSERT INTO assets (product_id, identification_number, purchase_date, status, location, assigned_to_id, status_change_date, is_deleted)
VALUES
(1, 'ASSET-001', '2025-01-01', 'active', 'MANHATTAN', 1, '2025-05-01', FALSE),
(2, 'ASSET-002', '2025-02-01', 'inactive', 'MANHATTAN', NULL, '2025-05-02', FALSE),
(3, 'ASSET-003', '2025-03-01', 'active', 'MANHATTAN', 3, '2025-05-03', FALSE),
(4, 'ASSET-004', '2025-04-01', 'maintenance', 'UNION_SQ', NULL, '2025-05-04', FALSE),
(5, 'ASSET-005', '2025-05-01', 'retired', 'UNION_SQ', NULL, '2025-05-05', TRUE);

-- Insert dummy data into the `asset_history` table
INSERT INTO asset_history (asset_id, staff_id, assigned_at, returned_at, notes)
VALUES
(1, 1, '2025-05-01 10:00:00', '2025-05-10 15:00:00', 'Assigned for project A'),
(2, 2, '2025-05-02 11:30:00', NULL, 'Currently in use'),
(3, 3, '2025-05-03 14:45:00', '2025-05-12 12:00:00', 'Returned in good condition'),
(4, 4, '2025-05-04 09:15:00', NULL, 'Assigned for maintenance'),
(5, 5, '2025-05-05 16:20:00', '2025-05-15 10:30:00', 'Returned with minor damage');

-- Insert dummy data into the `activity_logs` table
INSERT INTO activity_logs (action, entity_type, entity_id, description, timestamp)
VALUES
('CREATE', 'asset', 1, 'Created a new asset', '2025-05-01 10:00:00'),
('UPDATE', 'product', 2, 'Updated product description', '2025-05-02 11:30:00'),
('DELETE', 'staff', 3, 'Deleted staff record', '2025-05-03 14:45:00'),
('ASSIGN', 'asset', 4, 'Assigned asset to staff', '2025-05-04 09:15:00'),
('RETURN', 'asset', 5, 'Returned asset to inventory', '2025-05-05 16:20:00');
