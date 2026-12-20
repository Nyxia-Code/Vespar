# Background Monitoring

Vespar checks Twitch while the popup is closed, provided the browser and extension are running and your account is connected.

Open **Settings > General > Refresh mode**.

| Mode | Scheduled interval |
| --- | --- |
| Performance | 30 seconds |
| Balanced (default) | 60 seconds |
| Efficiency | 2 minutes |
| Battery saver | 5 minutes |
| Manual | No scheduled stream checks |

Intervals are targets, not guarantees. Browser sleep, network failures and Twitch rate limits can delay checks. Manual mode still permits session validation.

Use the refresh button to request updated data. When a connection fails, Vespar may show cached information and a retry option. Respect rate-limit messages instead of repeatedly refreshing.

Desktop alerts and auto-open rely on detected live changes. Choose a scheduled mode if you want these features to work without manually refreshing. Vespar cannot monitor while your browser is completely closed.

---

[Home](./index.md) · [Troubleshooting](./Troubleshooting.md) · [Report an issue](https://github.com/Nyxia-Code/Vespar/issues)
