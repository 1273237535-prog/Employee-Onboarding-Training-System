import './globals.css';

export const metadata = {
  title: '醉清风员工入职培训系统',
  description: '员工入职培训 formal API 联调版',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
