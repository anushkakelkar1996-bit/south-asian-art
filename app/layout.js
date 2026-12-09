import "./globals.css";
export const metadata = { title: "South Asian Archive", description: "Open access South Asian art from museum collections, spanning every century. Free to use." };
export default function RootLayout({ children }) {
  return (<html lang="en"><body>{children}</body></html>);
}
