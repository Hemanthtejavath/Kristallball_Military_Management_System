-- Kristallball Initial Seed Data for PostgreSQL / Supabase
-- Default test account password hashes correspond to bcrypt cost factor 10.

-- 1. Base Locations
INSERT INTO bases (name, location) VALUES
('Fort Alpha', 'Northern Command, Sector 7'),
('Camp Bravo', 'Eastern Frontier, Zone 12'),
('Base Charlie', 'Southern Region, Area 3');

-- 2. System Users
-- Passwords: admin_user (AdminPass123!), commander_alpha & commander_bravo (CommandPass123!), logistics_officer (LogisticsPass123!)
INSERT INTO users (username, password_hash, full_name, role, base_id) VALUES
('admin_user', '$2a$10$8KzaN6JHMVqEMKFMaOGOxeHpDMOszKNB6iGRmLerCGOHyLSA5K5Ue', 'General Admin', 'ADMIN', NULL),
('commander_alpha', '$2a$10$vQ9z1F5K.VmOjIcCdE1rAe7oGFbVwK5yGxLpA9KjVxZjF3NqFmHRS', 'Col. James Mitchell', 'BASE_COMMANDER', 1),
('logistics_officer', '$2a$10$PfT6mDh5a7L3rGtS/CjZzuN9k5jVX8LQm2.Z4DF3r7pKs1T8eWv6C', 'Lt. Sarah Chen', 'LOGISTICS_OFFICER', 1),
('commander_bravo', '$2a$10$vQ9z1F5K.VmOjIcCdE1rAe7oGFbVwK5yGxLpA9KjVxZjF3NqFmHRS', 'Maj. Robert Hayes', 'BASE_COMMANDER', 2);

-- 3. Equipment Categories & Catalog
INSERT INTO equipment_types (name, category, description) VALUES
('M4 Carbine', 'WEAPON', 'Standard issue 5.56mm assault rifle'),
('M9 Beretta', 'WEAPON', '9mm semi-automatic pistol'),
('M240B', 'WEAPON', '7.62mm general-purpose machine gun'),
('Humvee (M1151)', 'VEHICLE', 'High Mobility Multipurpose Wheeled Vehicle'),
('MRAP Cougar', 'VEHICLE', 'Mine-Resistant Ambush Protected vehicle'),
('M1 Abrams', 'VEHICLE', 'Main battle tank'),
('5.56mm NATO Rounds', 'AMMUNITION', 'Standard rifle ammunition (per 1000 rounds)'),
('9mm Parabellum', 'AMMUNITION', 'Standard pistol ammunition (per 1000 rounds)'),
('7.62mm NATO Rounds', 'AMMUNITION', 'Machine gun / sniper ammunition (per 1000 rounds)'),
('40mm Grenade', 'AMMUNITION', 'Grenade launcher rounds (per 100 rounds)');

-- 4. Initial Procurement Records
INSERT INTO purchases (base_id, equipment_type_id, quantity, unit_cost, supplier, notes, created_by, created_at) VALUES
(1, 1, 150, 1200.00, 'Colt Defense LLC', 'Initial stock order Q1', 1, '2024-01-15 09:00:00'),
(1, 4, 12, 220000.00, 'AM General', 'Fleet expansion', 1, '2024-01-20 10:30:00'),
(1, 7, 500, 350.00, 'Federal Ammunition', 'Training ammunition supply', 3, '2024-02-01 08:00:00'),
(1, 2, 80, 650.00, 'Beretta USA', 'Sidearm procurement', 3, '2024-02-10 11:00:00'),
(1, 8, 200, 280.00, 'Winchester', 'Pistol ammunition resupply', 3, '2024-03-05 09:30:00'),
(2, 1, 100, 1200.00, 'Colt Defense LLC', 'Initial deployment stock', 1, '2024-01-18 14:00:00'),
(2, 5, 8, 750000.00, 'Force Protection Inc', 'Patrol vehicle order', 1, '2024-02-05 09:00:00'),
(2, 7, 300, 350.00, 'Federal Ammunition', 'Operational readiness stock', 3, '2024-02-15 10:00:00'),
(2, 9, 100, 420.00, 'Lake City AAP', 'Machine gun ammunition', 3, '2024-03-01 08:30:00'),
(3, 6, 4, 8500000.00, 'General Dynamics', 'Armor division establishment', 1, '2024-01-25 11:00:00'),
(3, 1, 200, 1200.00, 'Colt Defense LLC', 'Full company outfitting', 1, '2024-02-01 09:00:00'),
(3, 3, 30, 7000.00, 'FN Herstal', 'Support weapons procurement', 1, '2024-02-20 10:00:00'),
(3, 7, 800, 350.00, 'Federal Ammunition', 'Large-scale training prep', 3, '2024-03-10 09:00:00'),
(3, 10, 50, 150.00, 'Nammo', 'Grenade launcher rounds', 3, '2024-03-15 08:00:00');

-- 5. Inter-Base Asset Transfers
INSERT INTO transfers (source_base_id, destination_base_id, equipment_type_id, quantity, status, notes, initiated_by, created_at, completed_at) VALUES
(1, 2, 1, 25, 'COMPLETED', 'Reinforcement for eastern patrol', 3, '2024-03-01 09:00:00', '2024-03-02 14:00:00'),
(1, 3, 7, 100, 'COMPLETED', 'Ammunition redistribution', 3, '2024-03-05 10:00:00', '2024-03-06 11:00:00'),
(3, 2, 1, 30, 'COMPLETED', 'Cross-base rebalancing', 3, '2024-03-10 08:00:00', '2024-03-11 09:00:00'),
(2, 1, 9, 20, 'COMPLETED', 'Surplus ammunition transfer', 3, '2024-03-15 14:00:00', '2024-03-16 10:00:00'),
(1, 3, 4, 3, 'IN_TRANSIT', 'Vehicle deployment to southern region', 3, '2024-03-20 09:00:00', NULL),
(3, 1, 3, 5, 'PENDING', 'Support weapon redistribution request', 3, '2024-03-22 11:00:00', NULL);

-- 6. Personnel Assignments
INSERT INTO assignments (base_id, equipment_type_id, quantity, assigned_to, purpose, status, assigned_by, created_at) VALUES
(1, 1, 30, 'Alpha Company, 1st Platoon', 'Patrol duty rotation', 'ACTIVE', 2, '2024-02-15 08:00:00'),
(1, 2, 15, 'Alpha Company, Officers', 'Standard sidearm issue', 'ACTIVE', 2, '2024-02-15 08:30:00'),
(1, 4, 4, 'Alpha Company, Transport Unit', 'Patrol vehicle assignment', 'ACTIVE', 2, '2024-02-20 09:00:00'),
(2, 1, 40, 'Bravo Company, 2nd Platoon', 'Eastern frontier patrol', 'ACTIVE', 4, '2024-02-18 08:00:00'),
(2, 5, 3, 'Bravo Company, Recon Unit', 'Forward operating base security', 'ACTIVE', 4, '2024-03-01 10:00:00'),
(3, 6, 2, 'Charlie Armor Division', 'Field exercise deployment', 'ACTIVE', 1, '2024-03-05 09:00:00'),
(3, 1, 50, 'Charlie Company, Full Company', 'Training exercise', 'RETURNED', 1, '2024-02-25 08:00:00');

-- 7. Consumed Equipment Records
INSERT INTO expenditures (base_id, equipment_type_id, quantity, reason, expended_by, created_at) VALUES
(1, 7, 50, 'Weekly marksmanship training — A Company', 2, '2024-03-01 14:00:00'),
(1, 8, 30, 'Pistol qualification course', 2, '2024-03-05 16:00:00'),
(2, 7, 40, 'Eastern frontier live-fire exercise', 4, '2024-03-08 10:00:00'),
(2, 9, 15, 'Machine gun range qualification', 4, '2024-03-12 11:00:00'),
(3, 7, 120, 'Battalion-level field training exercise', 1, '2024-03-15 09:00:00'),
(3, 10, 10, 'Grenade launcher certification', 1, '2024-03-18 13:00:00'),
(1, 7, 35, 'Monthly combat readiness drill', 2, '2024-03-20 15:00:00');

-- 8. Audit Trail Samples
INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, created_at) VALUES
(1, 'PURCHASE', 'purchase', 1, 'Purchased 150x M4 Carbine for Fort Alpha from Colt Defense LLC', '2024-01-15 09:00:00'),
(1, 'PURCHASE', 'purchase', 2, 'Purchased 12x Humvee (M1151) for Fort Alpha from AM General', '2024-01-20 10:30:00'),
(3, 'TRANSFER', 'transfer', 1, 'Transferred 25x M4 Carbine from Fort Alpha to Camp Bravo', '2024-03-01 09:00:00'),
(2, 'ASSIGNMENT', 'assignment', 1, 'Assigned 30x M4 Carbine to Alpha Company, 1st Platoon at Fort Alpha', '2024-02-15 08:00:00'),
(2, 'EXPENDITURE', 'expenditure', 1, 'Expended 50x 5.56mm NATO Rounds at Fort Alpha — Weekly marksmanship training', '2024-03-01 14:00:00'),
(3, 'TRANSFER', 'transfer', 2, 'Transferred 100x 5.56mm NATO Rounds from Fort Alpha to Base Charlie', '2024-03-05 10:00:00');
