export default function Template({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="prism-page-enter">{children}</div>;
}
