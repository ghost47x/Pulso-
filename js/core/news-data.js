// Machinery and automation news, curated by hand on 2026-12-14.
// Headlines link to the original publisher. Summaries are short and written for Pulso;
// Chinese titles are our translations. To keep this live, replace NEWS with an RSS or
// news API call made from a small server (browsers block most cross-site feeds).
const NEWS_UPDATED = '2026-12-14';
const NEWS = [
  {
    date: '2026-12-11', source: 'Control Engineering', tag: 'automation',
    url: 'https://www.controleng.com/latest-automation-mergers-november-2026-ai-powered-robotics-control-valves-plc-programming/',
    en: { title: 'Latest automation mergers, November 2026', sum: 'Rockwell Automation agreed to buy Agilox, maker of AI-driven autonomous forklifts. Machine-monitoring company Tractian raised a US$130 million Series D at a US$1.4 billion valuation, and Path Robotics raised US$300 million for AI welding robots.' },
    zh: { title: '2026 年 11 月自動化產業併購動態', sum: 'Rockwell Automation 同意收購 AI 自主堆高機廠商 Agilox。設備監測公司 Tractian 完成 1.3 億美元 D 輪募資，估值 14 億美元；Path Robotics 則為 AI 焊接機器人募得 3 億美元。' },
  },
  {
    date: '2026-12-03', source: 'Control.com', tag: 'automation',
    url: 'https://control.com/news/the-conveyor-november-2026-automation-and-robotics-news-roundup/',
    en: { title: 'The Conveyor: November 2026 automation and robotics roundup', sum: 'OMRON opened orders for its LD150 and LD300 autonomous mobile robots, Banner released the CTL50 tower light, and Pepperl+Fuchs expanded its R2000 LiDAR sensor family.' },
    zh: { title: '《The Conveyor》2026 年 11 月自動化與機器人新聞彙整', sum: 'OMRON 開放 LD150 與 LD300 自主移動機器人訂購，Banner 推出 CTL50 塔燈，Pepperl+Fuchs 擴充 R2000 光達感測器系列。' },
  },
  {
    date: '2026-12-01', source: 'Taiwan News', tag: 'taiwan',
    url: 'https://www.taiwannews.com.tw/en/news/6483180',
    en: { title: "Taiwan's Hiwin expands into Malaysia's semiconductor hub", sum: 'Hiwin is setting up in Penang to supply precision motion components to the chip industry there, working with a local chip test equipment maker. Shipments are planned to start next year.' },
    zh: { title: '上銀科技進軍馬來西亞半導體重鎮', sum: '上銀（Hiwin）於檳城設立據點，為當地半導體產業供應精密傳動元件，並與當地晶片測試設備商合作，預計明年開始出貨。' },
  },
  {
    date: '2026-11-10', source: 'Taiwan News', tag: 'taiwan',
    url: 'https://www.taiwannews.com.tw/en/news/6474453',
    en: { title: 'Taiwan machine tool exports reach NT$5.49 billion in October', sum: 'Machine tool exports dipped 0.5% from September but rose 18.49% from a year earlier. Exports of machine tool parts were up 14.5% over the first ten months.' },
    zh: { title: '台灣 10 月工具機出口達新台幣 54.9 億元', sum: '工具機出口較 9 月微降 0.5%，但年增 18.49%。前十個月工具機零組件出口成長 14.5%。' },
  },
  {
    date: '2026-10-13', source: 'Taipei Times', tag: 'taiwan',
    url: 'https://www.taipeitimes.com/News/biz/archives/2026/10/13/2003865842',
    en: { title: 'Machinery exports rising: industry group', sum: "Taiwan's machinery exports rose 29.9% year on year to US$3.437 billion in September, the 20th monthly increase in a row, driven by AI and semiconductor demand. The industry group also warned about geopolitical risks." },
    zh: { title: '產業公會：機械出口持續成長', sum: '台灣 9 月機械出口年增 29.9%，達 34.37 億美元，連續第 20 個月成長，主要受 AI 與半導體需求帶動。公會同時提醒地緣政治風險。' },
  },
];
