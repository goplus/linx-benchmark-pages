# 基准测试报告

最新：`v0.12.12`（2026-12-24） · [Xiaozhi](#xiaozhi) · [Realtime](#realtime) · [版本总览](#版本总览)

## Xiaozhi

`v0.12.12`（较 `v0.12.8`） · [xrobotd#3524](https://github.com/qbox/xrobotd/issues/3524) · [完整报告](https://e-bench.qiniu.io/benchmarks/205ec379-f8c8-5ee0-958e-ff11371a9080/report)

| 指标 | 灵矽 WebSocket | 小智官方 WebSocket | 小智官方 MQTT |
| --- | ---: | ---: | ---: |
| 场景可用率 | 100% | 100% | 100% |
| 连接延迟 | 124 ms (-27ms) | 215 ms | 293 ms |
| 文本首音 | 720 ms (-10ms) | 1058 ms | 959 ms |
| 端到端首音 | 1227 ms (🟢 -183ms) | 928 ms | 1357 ms |
| ↳ TTFA | 636 ms (🟢 -196ms) | 355 ms | 786 ms |
| ↳ 接话率 | 100% | 100% | 100% |
| 打断延迟 | 548 ms (🔴 +82ms) | 540 ms | 474 ms |
| ↳ 打断成功率 | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% (🔴 +100pp) | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% |
| ↳ 误回复率 | 50% | 50% | 50% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% |

<details>
<summary>历史版本明细（最近 8 版）</summary>

| 指标 | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/efecba0a-3389-5b15-9869-9909574c8c9d/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/19a738b0-ded9-58a5-9a9f-724517ffaa4c/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/38d8fad7-6ff6-5b42-958a-1d4dbb3a8d32/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/787ab64e-f3be-56e9-a57c-e4e1236c948d/report) | [`v0.12.5`](https://e-bench.qiniu.io/benchmarks/12892a11-74f3-540b-b78e-5f51b8a9b659/report) | [`v0.12.6`](https://e-bench.qiniu.io/benchmarks/bc1d635e-a42e-598f-9b03-e8f4121d253c/report) | [`v0.12.8`](https://e-bench.qiniu.io/benchmarks/7c7a90cd-2dce-57b3-8dd5-164781888486/report) | [`v0.12.12`](https://e-bench.qiniu.io/benchmarks/205ec379-f8c8-5ee0-958e-ff11371a9080/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 96.7% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 99 ms | 105 ms | 110 ms | 120 ms | 122 ms | 96 ms | 151 ms | 124 ms |
| 文本首音 | 869 ms | 671 ms | 964 ms | 769 ms | 847 ms | 795 ms | 730 ms | 720 ms |
| 端到端首音 | 1248 ms | 1311 ms | 1479 ms | 1514 ms | 1501 ms | 1410 ms | 1410 ms | 1227 ms |
| ↳ TTFA | 658 ms | 733 ms | 865 ms | 909 ms | 879 ms | 823 ms | 832 ms | 636 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 456 ms | 460 ms | 453 ms | 460 ms | 458 ms | 465 ms | 466 ms | 548 ms |
| ↳ 打断成功率 | 100% | 66.7% | 100% | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 60% | 50% | 50% | 50% | 50% | 50% | 50% | 50% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

</details>

### 版本趋势

![Xiaozhi · 端到端首音 趋势](charts/xiaozhi-e2e.svg)

## Realtime

`v0.12.12`（较 `v0.12.8`） · [xrobotd#3524](https://github.com/qbox/xrobotd/issues/3524) · [完整报告](https://e-bench.qiniu.io/benchmarks/c36edd96-ee74-55f1-97fe-3a8c79da16f6/report)

| 指标 | 灵矽 WebSocket | 灵矽 WebRTC | 千问 WebSocket | 千问 WebRTC | 豆包 WebSocket |
| --- | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 111 ms (-23ms) | 342 ms (+4ms) | 77 ms | 328 ms | 121 ms |
| TTFT | 196 ms (🟢 -67ms) | 300 ms (-23ms) | 206 ms | 230 ms | N/A |
| 端到端首音 | 1526 ms (-32ms) | 2014 ms (-18ms) | 882 ms | 1280 ms | 1090 ms |
| ↳ TTFA | 821 ms (-32ms) | 1175 ms (-20ms) | 351 ms | 437 ms | 321 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 137 ms (+43ms) | 146 ms (-22ms) | 300 ms | 690 ms | 1054 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 66.7% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 0% | 0% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 0% |
| ↳ 误回复率 | 50% (🔴 +50pp) | 50% (🔴 +50pp) | 50% | 50% | 0% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% |

<details>
<summary>历史版本明细（最近 8 版）</summary>

#### 灵矽 WebSocket

| 指标 | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) | [`v0.12.5`](https://e-bench.qiniu.io/benchmarks/37c9ddcb-fbf3-52be-a079-49b563ad4ce2/report) | [`v0.12.6`](https://e-bench.qiniu.io/benchmarks/70c927b4-5bc3-5f55-99d5-ff95854ee5d7/report) | [`v0.12.8`](https://e-bench.qiniu.io/benchmarks/155b1813-6a6d-5823-ac67-edaaafa1cf0b/report) | [`v0.12.12`](https://e-bench.qiniu.io/benchmarks/c36edd96-ee74-55f1-97fe-3a8c79da16f6/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 133 ms | 141 ms | 123 ms | 144 ms | 150 ms | 152 ms | 134 ms | 111 ms |
| TTFT | 360 ms | 589 ms | 292 ms | 232 ms | 472 ms | 286 ms | 263 ms | 196 ms |
| 端到端首音 | 2529 ms | 1596 ms | 1507 ms | 1521 ms | 1461 ms | 1932 ms | 1558 ms | 1526 ms |
| ↳ TTFA | 1823 ms | 891 ms | 800 ms | 816 ms | 753 ms | 1227 ms | 853 ms | 821 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 96 ms | 94 ms | 96 ms | 96 ms | 95 ms | 95 ms | 94 ms | 137 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 50% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

#### 灵矽 WebRTC

| 指标 | [`v0.11.100`](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) | [`v0.12.0`](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) | [`v0.12.1`](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) | [`v0.12.2`](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) | [`v0.12.5`](https://e-bench.qiniu.io/benchmarks/37c9ddcb-fbf3-52be-a079-49b563ad4ce2/report) | [`v0.12.6`](https://e-bench.qiniu.io/benchmarks/70c927b4-5bc3-5f55-99d5-ff95854ee5d7/report) | [`v0.12.8`](https://e-bench.qiniu.io/benchmarks/155b1813-6a6d-5823-ac67-edaaafa1cf0b/report) | [`v0.12.12`](https://e-bench.qiniu.io/benchmarks/c36edd96-ee74-55f1-97fe-3a8c79da16f6/report) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 场景可用率 | 96.7% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 连接延迟 | 337 ms | 338 ms | 342 ms | 340 ms | 332 ms | 334 ms | 338 ms | 342 ms |
| TTFT | 252 ms | 341 ms | 308 ms | 332 ms | 222 ms | 319 ms | 323 ms | 300 ms |
| 端到端首音 | 2122 ms | 1993 ms | 2098 ms | 2125 ms | 2102 ms | 2174 ms | 2032 ms | 2014 ms |
| ↳ TTFA | 1287 ms | 1154 ms | 1261 ms | 1287 ms | 1263 ms | 1336 ms | 1195 ms | 1175 ms |
| ↳ 接话率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 打断延迟 | 168 ms | 164 ms | 167 ms | 165 ms | 167 ms | 166 ms | 168 ms | 146 ms |
| ↳ 打断成功率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 停顿 · 抢话率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| 附和 · 误停止率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| 背景人声 · 误打断率 | 100% | 100% | 100% | 100% | 100% | 100% | 100% | 100% |
| ↳ 误回复率 | 16.7% | 0% | 0% | 0% | 0% | 0% | 0% | 50% |
| 背景噪声 · 误打断率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |
| ↳ 误回复率 | 0% | 0% | 0% | 0% | 0% | 0% | 0% | 0% |

</details>

### 版本趋势

![Realtime · 端到端首音 趋势](charts/realtime-e2e.svg)

## 版本总览

| 版本 | 日期 | Xiaozhi 首音 (WebSocket) | Realtime 首音 (WebSocket / WebRTC) | 报告 |
| --- | --- | ---: | ---: | --- |
| `v0.12.12` ([#3524](https://github.com/qbox/xrobotd/issues/3524)) | 2026-12-24 | 1227 ms | 1526 / 2014 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/205ec379-f8c8-5ee0-958e-ff11371a9080/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/c36edd96-ee74-55f1-97fe-3a8c79da16f6/report) |
| `v0.12.8` ([#3475](https://github.com/qbox/xrobotd/issues/3475)) | 2026-12-11 | 1410 ms | 1558 / 2032 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/7c7a90cd-2dce-57b3-8dd5-164781888486/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/155b1813-6a6d-5823-ac67-edaaafa1cf0b/report) |
| `v0.12.6` ([#3469](https://github.com/qbox/xrobotd/issues/3469)) | 2026-12-09 | 1410 ms | 1932 / 2174 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/bc1d635e-a42e-598f-9b03-e8f4121d253c/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/70c927b4-5bc3-5f55-99d5-ff95854ee5d7/report) |
| `v0.12.5` ([#3457](https://github.com/qbox/xrobotd/issues/3457)) | 2026-12-08 | 1501 ms | 1461 / 2102 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/12892a11-74f3-540b-b78e-5f51b8a9b659/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/37c9ddcb-fbf3-52be-a079-49b563ad4ce2/report) |
| `v0.12.2` ([#3430](https://github.com/qbox/xrobotd/issues/3430)) | 2026-12-03 | 1514 ms | 1521 / 2125 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/787ab64e-f3be-56e9-a57c-e4e1236c948d/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/be2ccfa2-bd02-53d2-a6d8-92bc14945455/report) |
| `v0.12.1` ([#3422](https://github.com/qbox/xrobotd/issues/3422)) | 2026-12-02 | 1479 ms | 1507 / 2098 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/38d8fad7-6ff6-5b42-958a-1d4dbb3a8d32/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/aacd73c8-fca2-59a0-945c-34e3bef24a02/report) |
| `v0.12.0` ([#3404](https://github.com/qbox/xrobotd/issues/3404)) | 2026-12-02 | 1311 ms | 1596 / 1993 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/19a738b0-ded9-58a5-9a9f-724517ffaa4c/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/d18f0740-8b42-5385-8095-d2662471fd66/report) |
| `v0.11.100` ([#3364](https://github.com/qbox/xrobotd/issues/3364)) | 2026-11-30 | 1248 ms | 2529 / 2122 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/efecba0a-3389-5b15-9869-9909574c8c9d/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/26225142-3963-5ae7-9cfe-82a3322307ad/report) |
| `v0.11.99` ([#3334](https://github.com/qbox/xrobotd/issues/3334)) | 2026-11-19 | 1296 ms | 1452 / 1972 ms | [Xiaozhi](https://e-bench.qiniu.io/benchmarks/80857c5a-e130-5c78-86d1-dd113e6880b1/report) · [Realtime](https://e-bench.qiniu.io/benchmarks/a5d3b75a-5616-50e6-bc56-18b456e29cee/report) |

---

<sub>🟢/🔴 表示较上版显著变化（延迟 ≥10% 且超阈值，可用率 ≥1pp，其余比率 ≥5pp） · 环境：`production` · 共 `9` 个发布版本 · 更新于 `2026-12-25 11:23:39 UTC+8` · Raw JSON：[index](data/index.json) / [xiaozhi](data/xiaozhi.json) / [realtime](data/realtime.json)</sub>
