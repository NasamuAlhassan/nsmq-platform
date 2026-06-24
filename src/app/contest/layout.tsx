export default function ContestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-nsmq-contest-bg text-white">{children}</div>
  );
}