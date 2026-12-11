import "./globals.css";
export const metadata = { title: "Mughal Art Archive", description: "Open access art from the Mughal world and South Asia, fetched live from museum collections, spanning every century. Free to use." };
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#fffcf6" };
export default function RootLayout({ children }) {
  return (<html lang="en">
    <head>
      <link rel="preconnect" href="https://fonts.googleapis.com"/>
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin=""/>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700;800&display=swap"/>
    </head>
    <body>{children}</body>
  </html>);
}
