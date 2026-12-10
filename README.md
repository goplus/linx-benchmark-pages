# 基准测试报告

最新：`v0.12.3`（2026-12-09） · [Xiaozhi](#xiaozhi) · [Realtime](#realtime) · [版本总览](#版本总览)

## Xiaozhi

`v0.12.3`（较 `v0.12.5`） · [xrobotd#3438](https://github.com/qbox/xrobotd/issues/3438) · [完整报告](https://e-bench.qiniu.io/benchmarks/da18b74e-2c77-5aa8-8f16-778ad381d60f/report)

| 指标 | 灵矽 WebSocket | 小智官方 WebSocket | 小智官方 MQTT |
| --- | ---: | ---: | ---: |
| 场景可用率 | 100% | 100% | 100% |
| 连接延迟 | 127 ms (-14ms) | 197 ms | 287 ms |
| 文本首音 | 1187 ms (+8ms) | 903 ms | 870 ms |
| 端到端首音 | 1911 ms (+19ms) | 1303 ms | 2071 ms |
| ↳ TTFA | 1325 ms (+6ms) | 735 ms | 1456 ms |
| ↳ 接话率 | 100% | 100% | 100% |
| 打断延迟 | 507 ms (+49ms) | 522 ms | 513 ms |
| ↳ 打断成功率 | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% |
| 附和 · 误停止率 | 0% | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% |
| ↳ 误回复率 | 50% | 50% | 50% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% |

<details>
<summary>历史版本明细（最近 7 版）</summary>

| 指标 | [`v0.11.99`](https://e-bench.qiniu.io/benchmarks/80857c5a-e130-5c78-86d1-dd113e6880b1/report) | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/efecba0a-3389-5b15-9869-9909574c8c9d/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/19a738b0-ded9-58a5-9a9f-724517ffaa4c/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/38d8fad7-6ff6-5b42-958a-1d4dbb3a8d32/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/787ab64e-f3be-56e9-a57c-e4e1236c948d/report) | [`v0.12.5`](https://e-bench.qiniu.io/benchmarks/12892a11-74f3-540b-b78e-5f51b8a9b659/report) | [`v0.12.3`](https://e-bench.qiniu.io/benchmarks/da18b74e-2c77-5aa8-8f16-778ad381d60f/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 96.7% | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 130 ms | 99 ms | 105 ms | 110 ms | 120 ms | 141 ms | 127 ms |
| 文本首音 | 898 ms | 869 ms | 671 ms | 964 ms | 769 ms | 1179 ms | 1187 ms |
| 端到端首音 | 1296 ms | 1248 ms | 1311 ms | 1479 ms | 1514 ms | 1892 ms | 1911 ms |
| ↳ TTFA | 702 ms | 658 ms | 733 ms | 865 ms | 909 ms | 1319 ms | 1325 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 542 ms | 456 ms | 460 ms | 453 ms | 460 ms | 458 ms | 507 ms |
| ↳ 打断成功率 | 100% | 100% | 66.7% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 50% | 60% | 50% | 50% | 50% | 50% | 50% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

</details>

### 版本趋势

![Xiaozhi · 端到端首音 趋势](charts/xiaozhi-e2e.svg)

## Realtime

`v0.12.3`（较 `v0.12.5`） · [xrobotd#3438](https://github.com/qbox/xrobotd/issues/3438) · [完整报告](https://e-bench.qiniu.io/benchmarks/2103ca47-76f3-5d86-9dfb-51a9781b1348/report)

| 指标 | 灵矽 WebSocket | 灵矽 WebRTC | 千问 WebSocket | 千问 WebRTC | 豆包 WebSocket |
| --- | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 131 ms (+8ms) | 340 ms (+2ms) | 65 ms | 352 ms | 135 ms |
| TTFT | 314 ms (🔴 +77ms) | 246 ms (+31ms) | 206 ms | 216 ms | N/A |
| 端到端首音 | 1473 ms (-28ms) | 2021 ms (-203ms) | 890 ms | 1311 ms | 1290 ms |
| ↳ TTFA | 769 ms (-28ms) | 1187 ms (🟢 -200ms) | 358 ms | 459 ms | 476 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 95 ms (+1ms) | 152 ms (-16ms) | 259 ms | 693 ms | 983 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 0% | 0% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 66.7% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% |

<details>
<summary>历史版本明细（最近 7 版）</summary>

#### 灵矽 WebSocket

| 指标 | [`v0.11.99`](https://e-bench.qiniu.io/benchmarks/a5d3b75a-5616-50e6-bc56-18b456e29cee/report) | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) | [`v0.12.5`](https://e-bench.qiniu.io/benchmarks/37c9ddcb-fbf3-52be-a079-49b563ad4ce2/report) | [`v0.12.3`](https://e-bench.qiniu.io/benchmarks/2103ca47-76f3-5d86-9dfb-51a9781b1348/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 112 ms | 133 ms | 141 ms | 123 ms | 144 ms | 123 ms | 131 ms |
| TTFT | 289 ms | 360 ms | 589 ms | 292 ms | 232 ms | 237 ms | 314 ms |
| 端到端首音 | 1452 ms | 2529 ms | 1596 ms | 1507 ms | 1521 ms | 1501 ms | 1473 ms |
| ↳ TTFA | 745 ms | 1823 ms | 891 ms | 800 ms | 816 ms | 797 ms | 769 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 96 ms | 96 ms | 94 ms | 96 ms | 96 ms | 94 ms | 95 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

#### 灵矽 WebRTC

| 指标 | [`v0.11.99`](https://e-bench.qiniu.io/benchmarks/a5d3b75a-5616-50e6-bc56-18b456e29cee/report) | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) | [`v0.12.5`](https://e-bench.qiniu.io/benchmarks/37c9ddcb-fbf3-52be-a079-49b563ad4ce2/report) | [`v0.12.3`](https://e-bench.qiniu.io/benchmarks/2103ca47-76f3-5d86-9dfb-51a9781b1348/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 96.7% | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 338 ms | 337 ms | 338 ms | 342 ms | 340 ms | 338 ms | 340 ms |
| TTFT | 314 ms | 252 ms | 341 ms | 308 ms | 332 ms | 215 ms | 246 ms |
| 端到端首音 | 1972 ms | 2122 ms | 1993 ms | 2098 ms | 2125 ms | 2224 ms | 2021 ms |
| ↳ TTFA | 1140 ms | 1287 ms | 1154 ms | 1261 ms | 1287 ms | 1387 ms | 1187 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 169 ms | 168 ms | 164 ms | 167 ms | 165 ms | 168 ms | 152 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 0% | 16.7% | 0% | 0% | 0% | 0% | 0% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

</details>

### 版本趋势

![Realtime · 端到端首音 趋势](charts/realtime-e2e.svg)

## 版本总览

| 版本 | 日期 | Xiaozhi 首音 (WebSocket) | Realtime 首音 (WebSocket / WebRTC) | 报告 |
| --- | --- | ---: | ---: | --- |
| `v0.12.3` ([#3438](https://github.com/qbox/xrobotd/issues/3438)) | 2026-12-09 | 1911 ms | 1473 / 2021 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/da18b74e-2c77-5aa8-8f16-778ad381d60f/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/2103ca47-76f3-5d86-9dfb-51a9781b1348/report) |
| `v0.12.5` ([#3457](https://github.com/qbox/xrobotd/issues/3457)) | 2026-12-08 | 1892 ms | 1501 / 2224 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/12892a11-74f3-540b-b78e-5f51b8a9b659/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/37c9ddcb-fbf3-52be-a079-49b563ad4ce2/report) |
| `v0.12.2` ([#3430](https://github.com/qbox/xrobotd/issues/3430)) | 2026-12-03 | 1514 ms | 1521 / 2125 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/787ab64e-f3be-56e9-a57c-e4e1236c948d/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) |
| `v0.12.1` ([#3422](https://github.com/qbox/xrobotd/issues/3422)) | 2026-12-02 | 1479 ms | 1507 / 2098 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/38d8fad7-6ff6-5b42-958a-1d4dbb3a8d32/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) |
| `v0.12.0` ([#3404](https://github.com/qbox/xrobotd/issues/3404)) | 2026-12-02 | 1311 ms | 1596 / 1993 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/19a738b0-ded9-58a5-9a9f-724517ffaa4c/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) |
| `v0.11.100` ([#3364](https://github.com/qbox/xrobotd/issues/3364)) | 2026-11-30 | 1248 ms | 2529 / 2122 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/efecba0a-3389-5b15-9869-9909574c8c9d/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) |
| `v0.11.99` ([#3334](https://github.com/qbox/xrobotd/issues/3334)) | 2026-11-19 | 1296 ms | 1452 / 1972 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/80857c5a-e130-5c78-86d1-dd113e6880b1/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/a5d3b75a-5616-50e6-bc56-18b456e29cee/report) |

---

<sub>🟢/🔴 表示较上版显著变化（延迟 ≥10% 且超阈值，可用率 ≥1pp，其余比率 ≥5pp） · 环境：`production` · 共 `7` 个发布版本 · 更新于 `2026-12-10 22:49:18 UTC+8` · Raw JSON：[index](data/index.json) / [xiaozhi](data/xiaozhi.json) / [realtime](data/realtime.json)</sub>
