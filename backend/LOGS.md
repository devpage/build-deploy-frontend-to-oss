# 日志系统使用指南

## 日志文件位置

所有日志文件都保存在 `backend/logs/` 目录下：

```
backend/logs/
├── error-2025-11-17.log      # 错误日志（按日期轮转）
├── app-2025-11-17.log         # 应用日志（INFO级别及以上，按日期轮转）
└── combined-2025-11-17.log    # 综合日志（所有级别，按日期轮转）
```

## 日志轮转策略

- **按日期轮转**：每天自动创建新的日志文件
- **文件大小限制**：单个日志文件最大 20MB
- **保留期限**：
  - 错误日志：保留 14 天
  - 综合日志：保留 14 天
  - 应用日志：保留 30 天

## 查看日志的常用命令

### 1. 查看最新日志

```bash
# 查看最新的应用日志（最后 50 行）
tail -50 logs/app-2025-11-17.log

# 查看最新的错误日志
tail -50 logs/error-2025-11-17.log

# 查看所有日志
tail -50 logs/combined-2025-11-17.log
```

### 2. 实时监���日志

```bash
# 实时跟踪应用日志（类似 tail -f）
tail -f logs/app-2025-11-17.log

# 实时跟踪错误日志
tail -f logs/error-2025-11-17.log
```

### 3. 搜索日志

```bash
# 搜索包含"发布"的日志
grep "发布" logs/app-2025-11-17.log

# 搜索包含"ERROR"的日志
grep "ERROR" logs/combined-2025-11-17.log

# 搜索特定时间段的日志
grep "15:13" logs/combined-2025-11-17.log

# 搜索包含特定 ID 的日志
grep "fd954156-68f2-4722-b4c2-8f24539592eb" logs/combined-2025-11-17.log
```

### 4. 查看历史日志

```bash
# 查看昨天的日志
tail -50 logs/app-2025-11-16.log

# 列出所有日志文件
ls -lh logs/

# 查看所有错误日志文件
ls -lh logs/error-*.log
```

### 5. 分析日志

```bash
# 统计错误日志的数量
grep -c "ERROR" logs/combined-2025-11-17.log

# 查看所有发布相关的日志
grep "发布\|deploy\|Deploy" logs/app-2025-11-17.log

# 查看最近的数据库操作日志
grep "数据库" logs/app-2025-11-17.log | tail -20
```

## 日志级别

- **ERROR**：错误信息（记录到 error 日志）
- **WARN**：警告信息
- **INFO**：一般信息（默认级别）
- **DEBUG**：调试信息（开发环境）

## 日志格式

```
2025-11-17 15:13:42 [INFO]: 创建发布任务: fd954156-68f2-4722-b4c2-8f24539592eb for build afc6e59f-b3b7-48ff-878c-1a5b8c5526d4
└── 时间戳           └── 级别  └── 消息内容
```

错误日志还会包含堆栈跟踪信息。

## 常见问题排查

### 1. 查看发布失败原因

```bash
# 查看最近的发布错误
grep -A 10 "发布.*失败\|deploy.*failed" logs/error-2025-11-17.log | tail -20
```

### 2. 查看构建错误

```bash
# 查看构��相关的错误
grep -A 10 "构建.*失败\|build.*failed" logs/error-2025-11-17.log
```

### 3. 查看数据库错误

```bash
# 查看数据库相关错误
grep -A 5 "数据库\|database" logs/error-2025-11-17.log
```

### 4. 查看 API 请求日志

```bash
# 查看所有 API 请求
grep "GET\|POST\|PUT\|DELETE" logs/app-2025-11-17.log
```

## 清理旧日志

日志会自动清理（根据保留期限），如果需要手动清理：

```bash
# 删除 30 天前的日志
find logs/ -name "*.log" -mtime +30 -delete

# 删除所有日志（小心使用！）
rm -rf logs/*.log
```

## 日志配置

日志配置文件位于：`src/utils/logger.ts`

可以修改以下参数：
- `maxSize`：单个日志文件最大大小
- `maxFiles`：日志文件保留时间
- `level`：日志级别（production: info, development: debug）
