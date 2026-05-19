# claude moitor

## 常用命令速查

```bash
# 一键启动（默认：custom 计划 + 实时视图）
claude-monitor

# 视图设置
claude-monitor --view realtime  # 可选值：realtime / daily / monthly

# 计划设置
claude-monitor --plan pro  # 可选值：pro / max5 / max20 / custom

# 主题设置
claude-monitor --theme dark  # 可选值：light / dark / classic / auto

# 时区设置
claude-monitor --timezone Asia/Shanghai

# 时间格式设置
claude-monitor --time-format 24h  # 可选值：12h / 24h

# 刷新设置
claude-monitor --refresh-rate 5
claude-monitor --refresh-per-second 1.0

# 配置管理与版本
claude-monitor --clear
claude-monitor --version

# 按日统计
claude-monitor --view daily

# 按月统计
claude-monitor --view monthly
```

### 官方参数表

| 参数                  | 默认值   | 说明                                                        |
| --------------------- | -------- | ----------------------------------------------------------- |
| --plan                | custom   | 订阅计划：pro/max5/max20/custom                             |
| --custom-limit-tokens | None     | custom 计划的 Token 限额（不提供时基于 P90 自动估算）       |
| --view                | realtime | 显示模式：realtime/daily/monthly                            |
| --timezone            | auto     | 时区设置（自动检测系统时区）                                |
| --time-format         | auto     | 时间格式：12h/24h/auto                                      |
| --theme               | auto     | 界面主题：light/dark/classic/auto                           |
| --refresh-rate        | 10       | 数据更新间隔（1–60 秒）                                     |
| --refresh-per-second  | 0.75     | 界面刷新频率（0.1–20 Hz）                                   |
| --reset-hour          | None     | 每日重置时间（0–23 时，当前版本仅保存配置，未参与限额计算） |
| --log-level           | INFO     | 日志级别：DEBUG/INFO/WARNING/ERROR/CRITICAL                 |
| --log-file            | None     | 将日志输出到指定文件路径                                    |
| --debug               | False    | 启用调试模式（等价于 --log-level DEBUG）                    |
| --version             | False    | 显示版本并退出                                              |
| --clear               | False    | 清除保存的配置                                              |

- 💰 Cost Usage：当前会话窗口内累计成本，包含输入/输出/缓存读写的计费，其中图标：< 50%🟢，50–80%🟡，≥ 80%🔴。
  - 对于 max 计划的订阅者，可以在重置时间前使用 Opus 安排大请求/重构快速消耗剩余的用量。
- 📊 Token Usage：当前会话窗口内累计 Token（input + output），与计划限额对比上色。
- 📨 Messages Usage：当前活跃会话的已发送消息数（用于参考）。
- ⏱️ Time to Reset：距离当前活跃会话窗口结束的剩余时间（基于“所属小时整点 + 5 小时”的滚动窗口，下方时间戳显示受 `--timezone` 与 `--time-format` 影响）。
- 🤖 Model Distribution：本窗口内按模型统计的 Token 占比（input + output）。
- 🔥 Burn Rate：最近 1 小时会话 Token 的平均消耗速率（越高代表消耗越快），单位 tokens/min。
- 💲 Cost Rate：按当前会话的平均速率估算的成本速度，单位 $/min。
- 🔮 Predictions：
  - Tokens will run out：基于“成本速率（$/min）与会话成本上限”预测会话用量耗尽时间。
  - Limit resets at：当前会话的结束时间，也是会话窗口重置时间。
    - 注意，会话窗口按首条消息所在小时的整点对齐，持续 5 小时（例如：10:30 发出首条消息，则该窗口为 10:00–15:00），期间消息归入同一窗口，仅在当前会话结束后才新开会话窗口。