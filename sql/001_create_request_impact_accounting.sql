-- 改善前後の時間を記録する補助テーブル
CREATE TABLE IF NOT EXISTS `request_impact_accounting` (
  `request_id` BIGINT NOT NULL,
  `before_hours` DECIMAL(10, 2) DEFAULT NULL COMMENT '改善前の1回あたり時間',
  `after_hours` DECIMAL(10, 2) DEFAULT NULL COMMENT '改善後の1回あたり時間',
  `monthly_count` DECIMAL(10, 2) DEFAULT 1 COMMENT '月間実行回数',
  `impact_note` TEXT DEFAULT NULL COMMENT '効果測定メモ',
  `updated_by` VARCHAR(100) DEFAULT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`request_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
