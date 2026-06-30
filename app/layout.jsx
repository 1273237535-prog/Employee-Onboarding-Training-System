import './globals.css';

export const metadata = {
  title: '内部学习通关系统',
  description: '新人入职学习、测验和通关闭环',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
