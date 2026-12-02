import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip
} from 'chart.js'

// Chart.js is tree-shaken: register only what the app's charts use. Import this file
// from every chart component; registering twice is harmless.
// (The annotation plugin is registered by BatteryChart, the only chart that needs it.)
Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip
)
