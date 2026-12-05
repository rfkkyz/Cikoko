USE cikoko_collection;

-- Table: admin_users
CREATE TABLE IF NOT EXISTS admin_users (
  id int(11) NOT NULL AUTO_INCREMENT,
  username varchar(100) NOT NULL,
  password_hash varchar(255) NOT NULL,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Default admin account: username = admin, password = cikoko123 (ubah segera di produksi)
INSERT IGNORE INTO admin_users (username, password_hash) VALUES
('admin', '$2y$10$5xqgyOe7mjD5jSCips3RWum5WcoRDH9sDX.OvE3vDW/xio36MDvhy');
