# Vercel 环境变量

在 Vercel → Project → Settings → Environment Variables 添加：

| 变量 | 说明 |
|------|------|
| `VAPID_PUBLIC_KEY` | web-push 公钥 |
| `VAPID_PRIVATE_KEY` | web-push 私钥（Sensitive） |
| `VAPID_SUBJECT` | 如 `mailto:your@email.com` |
| `CRON_SECRET` | 可选，用于 curl 手动测试 cron（Sensitive） |
| `ADMIN_SECRET` | 后台查看访问统计（按 IP 去重，Sensitive） |

Upstash Redis 通过 Vercel Integrations 关联后，会自动注入 `KV_REST_API_*` 或 `UPSTASH_REDIS_*`。

## 定时推送

使用 **Vercel Cron**（见 `vercel.json`），每天 UTC 00:00 = 北京时间 08:00。  
**不需要** cron-job.org。

手动测试：

```bash
curl -H "Authorization: Bearer 你的CRON_SECRET" https://daily-yong-shen.vercel.app/api/cron/send-pushes
```

成功响应示例：`{"checked":1,"sent":1,"skipped":0,"failed":0,...}`

## 访问统计（按 IP 去重）

站点加载时会自动请求 `/api/visit/track`，把每个 IP 记入 Upstash Redis。  
在 Vercel 环境变量中设置 `ADMIN_SECRET` 后，可用下面命令查看：

```bash
# 全站独立访客数（每个 IP 算 1 人）
curl -H "Authorization: Bearer 你的ADMIN_SECRET" https://daily-yong-shen.vercel.app/api/visit/stats

# 指定路径（SPA 默认是 /）
curl -H "Authorization: Bearer 你的ADMIN_SECRET" "https://daily-yong-shen.vercel.app/api/visit/stats?path=/"
```

响应示例：

```json
{
  "ok": true,
  "path": "/",
  "uniqueVisitors": 12,
  "totalViews": 48,
  "siteUniqueVisitors": 12,
  "siteTotalViews": 48
}
```

说明：
- `uniqueVisitors` / `siteUniqueVisitors`：独立访客数（同一 IP 只计 1 次）
- `totalViews` / `siteTotalViews`：总访问次数（同一 IP 多次打开会累加）
