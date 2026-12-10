import "./globals.css";
export const metadata = { title: "Mughal Art Archive", description: "Open access art from the Mughal world and South Asia, fetched live from museum collections, spanning every century. Free to use." };
export default function RootLayout({ children }) {
  return (<html lang="en"><body>{children}</body></html>);
}
