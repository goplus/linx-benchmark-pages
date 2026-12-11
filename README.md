# 基准测试报告

最新：`v0.12.6`（2026-12-09） · [Xiaozhi](#xiaozhi) · [Realtime](#realtime) · [版本总览](#版本总览)

## Xiaozhi

`v0.12.6`（较 `v0.12.3`） · [xrobotd#3469](https://github.com/qbox/xrobotd/issues/3469) · [完整报告](https://e-bench.qiniu.io/benchmarks/bc1d635e-a42e-598f-9b03-e8f4121d253c/report)

| 指标 | 灵矽 WebSocket | 小智官方 WebSocket | 小智官方 MQTT |
| --- | ---: | ---: | ---: |
| 场景可用率 | 100% | 100% | 100% |
| 连接延迟 | 96 ms (-14ms) | 199 ms | 273 ms |
| 文本首音 | 795 ms (+20ms) | 669 ms | 612 ms |
| 端到端首音 | 1410 ms (+92ms) | 921 ms | 1141 ms |
| ↳ TTFA | 823 ms (🔴 +132ms) | 352 ms | 543 ms |
| ↳ 接话率 | 100% | 100% | 100% |
| 打断延迟 | 465 ms (-18ms) | 550 ms | 373 ms |
| ↳ 打断成功率 | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% |
| 附和 · 误停止率 | 0% | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% |
| ↳ 误回复率 | 50% | 50% | 50% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% |

<details>
<summary>历史版本明细（最近 8 版）</summary>

| 指标 | [`v0.11.99`](https://e-bench.qiniu.io/benchmarks/80857c5a-e130-5c78-86d1-dd113e6880b1/report) | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/efecba0a-3389-5b15-9869-9909574c8c9d/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/19a738b0-ded9-58a5-9a9f-724517ffaa4c/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/38d8fad7-6ff6-5b42-958a-1d4dbb3a8d32/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/787ab64e-f3be-56e9-a57c-e4e1236c948d/report) | [`v0.12.5`](https://e-bench.qiniu.io/benchmarks/12892a11-74f3-540b-b78e-5f51b8a9b659/report) | [`v0.12.3`](https://e-bench.qiniu.io/benchmarks/da18b74e-2c77-5aa8-8f16-778ad381d60f/report) | [`v0.12.6`](https://e-bench.qiniu.io/benchmarks/bc1d635e-a42e-598f-9b03-e8f4121d253c/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 96.7% | 100% | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 130 ms | 99 ms | 105 ms | 110 ms | 120 ms | 122 ms | 110 ms | 96 ms |
| 文本首音 | 898 ms | 869 ms | 671 ms | 964 ms | 769 ms | 847 ms | 775 ms | 795 ms |
| 端到端首音 | 1296 ms | 1248 ms | 1311 ms | 1479 ms | 1514 ms | 1501 ms | 1318 ms | 1410 ms |
| ↳ TTFA | 702 ms | 658 ms | 733 ms | 865 ms | 909 ms | 879 ms | 691 ms | 823 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 542 ms | 456 ms | 460 ms | 453 ms | 460 ms | 458 ms | 483 ms | 465 ms |
| ↳ 打断成功率 | 100% | 100% | 66.7% | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 50% | 60% | 50% | 50% | 50% | 50% | 50% | 50% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

</details>

### 版本趋势

![Xiaozhi · 端到端首音 趋势](charts/xiaozhi-e2e.svg)

## Realtime

`v0.12.6`（较 `v0.12.3`） · [xrobotd#3469](https://github.com/qbox/xrobotd/issues/3469) · [完整报告](https://e-bench.qiniu.io/benchmarks/70c927b4-5bc3-5f55-99d5-ff95854ee5d7/report)

| 指标 | 灵矽 WebSocket | 灵矽 WebRTC | 千问 WebSocket | 千问 WebRTC | 豆包 WebSocket |
| --- | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 152 ms (+30ms) | 334 ms (-2ms) | 71 ms | 319 ms | 126 ms |
| TTFT | 286 ms (-5ms) | 319 ms (🔴 +54ms) | 209 ms | 215 ms | N/A |
| 端到端首音 | 1932 ms (🔴 +315ms) | 2174 ms (+159ms) | 880 ms | 1284 ms | 1414 ms |
| ↳ TTFA | 1227 ms (🔴 +315ms) | 1336 ms (🔴 +159ms) | 349 ms | 442 ms | 585 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 95 ms (-1ms) | 166 ms (-1ms) | 260 ms | 686 ms | 1070 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 100% | 66.7% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 0% | 0% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 33.3% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% |

<details>
<summary>历史版本明细（最近 8 版）</summary>

#### 灵矽 WebSocket

| 指标 | [`v0.11.99`](https://e-bench.qiniu.io/benchmarks/a5d3b75a-5616-50e6-bc56-18b456e29cee/report) | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) | [`v0.12.5`](https://e-bench.qiniu.io/benchmarks/37c9ddcb-fbf3-52be-a079-49b563ad4ce2/report) | [`v0.12.3`](https://e-bench.qiniu.io/benchmarks/2103ca47-76f3-5d86-9dfb-51a9781b1348/report) | [`v0.12.6`](https://e-bench.qiniu.io/benchmarks/70c927b4-5bc3-5f55-99d5-ff95854ee5d7/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 112 ms | 133 ms | 141 ms | 123 ms | 144 ms | 150 ms | 122 ms | 152 ms |
| TTFT | 289 ms | 360 ms | 589 ms | 292 ms | 232 ms | 472 ms | 291 ms | 286 ms |
| 端到端首音 | 1452 ms | 2529 ms | 1596 ms | 1507 ms | 1521 ms | 1461 ms | 1617 ms | 1932 ms |
| ↳ TTFA | 745 ms | 1823 ms | 891 ms | 800 ms | 816 ms | 753 ms | 912 ms | 1227 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 96 ms | 96 ms | 94 ms | 96 ms | 96 ms | 95 ms | 96 ms | 95 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

#### 灵矽 WebRTC

| 指标 | [`v0.11.99`](https://e-bench.qiniu.io/benchmarks/a5d3b75a-5616-50e6-bc56-18b456e29cee/report) | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) | [`v0.12.5`](https://e-bench.qiniu.io/benchmarks/37c9ddcb-fbf3-52be-a079-49b563ad4ce2/report) | [`v0.12.3`](https://e-bench.qiniu.io/benchmarks/2103ca47-76f3-5d86-9dfb-51a9781b1348/report) | [`v0.12.6`](https://e-bench.qiniu.io/benchmarks/70c927b4-5bc3-5f55-99d5-ff95854ee5d7/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 96.7% | 100% | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 338 ms | 337 ms | 338 ms | 342 ms | 340 ms | 332 ms | 336 ms | 334 ms |
| TTFT | 314 ms | 252 ms | 341 ms | 308 ms | 332 ms | 222 ms | 265 ms | 319 ms |
| 端到端首音 | 1972 ms | 2122 ms | 1993 ms | 2098 ms | 2125 ms | 2102 ms | 2015 ms | 2174 ms |
| ↳ TTFA | 1140 ms | 1287 ms | 1154 ms | 1261 ms | 1287 ms | 1263 ms | 1177 ms | 1336 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 169 ms | 168 ms | 164 ms | 167 ms | 165 ms | 167 ms | 167 ms | 166 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 0% | 16.7% | 0% | 0% | 0% | 0% | 0% | 0% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

</details>

### 版本趋势

![Realtime · 端到端首音 趋势](charts/realtime-e2e.svg)

## 版本总览

| 版本 | 日期 | Xiaozhi 首音 (WebSocket) | Realtime 首音 (WebSocket / WebRTC) | 报告 |
| --- | --- | ---: | ---: | --- |
| `v0.12.6` ([#3469](https://github.com/qbox/xrobotd/issues/3469)) | 2026-12-09 | 1410 ms | 1932 / 2174 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/bc1d635e-a42e-598f-9b03-e8f4121d253c/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/70c927b4-5bc3-5f55-99d5-ff95854ee5d7/report) |
| `v0.12.3` ([#3438](https://github.com/qbox/xrobotd/issues/3438)) | 2026-12-09 | 1318 ms | 1617 / 2015 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/da18b74e-2c77-5aa8-8f16-778ad381d60f/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/2103ca47-76f3-5d86-9dfb-51a9781b1348/report) |
| `v0.12.5` ([#3457](https://github.com/qbox/xrobotd/issues/3457)) | 2026-12-08 | 1501 ms | 1461 / 2102 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/12892a11-74f3-540b-b78e-5f51b8a9b659/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/37c9ddcb-fbf3-52be-a079-49b563ad4ce2/report) |
| `v0.12.2` ([#3430](https://github.com/qbox/xrobotd/issues/3430)) | 2026-12-03 | 1514 ms | 1521 / 2125 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/787ab64e-f3be-56e9-a57c-e4e1236c948d/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) |
| `v0.12.1` ([#3422](https://github.com/qbox/xrobotd/issues/3422)) | 2026-12-02 | 1479 ms | 1507 / 2098 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/38d8fad7-6ff6-5b42-958a-1d4dbb3a8d32/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) |
| `v0.12.0` ([#3404](https://github.com/qbox/xrobotd/issues/3404)) | 2026-12-02 | 1311 ms | 1596 / 1993 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/19a738b0-ded9-58a5-9a9f-724517ffaa4c/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) |
| `v0.11.100` ([#3364](https://github.com/qbox/xrobotd/issues/3364)) | 2026-11-30 | 1248 ms | 2529 / 2122 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/efecba0a-3389-5b15-9869-9909574c8c9d/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) |
| `v0.11.99` ([#3334](https://github.com/qbox/xrobotd/issues/3334)) | 2026-11-19 | 1296 ms | 1452 / 1972 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/80857c5a-e130-5c78-86d1-dd113e6880b1/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/a5d3b75a-5616-50e6-bc56-18b456e29cee/report) |

---

<sub>🟢/🔴 表示较上版显著变化（延迟 ≥10% 且超阈值，可用率 ≥1pp，其余比率 ≥5pp） · 环境：`production` · 共 `8` 个发布版本 · 更新于 `2026-12-11 12:57:45 UTC+8` · Raw JSON：[index](data/index.json) / [xiaozhi](data/xiaozhi.json) / [realtime](data/realtime.json)</sub>
