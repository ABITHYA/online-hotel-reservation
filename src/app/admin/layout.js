export default function AdminRootLayout({ children }) {
  // /admin/login is intentionally public; protected admin routes live in the
  // (protected) route group and enforce the verified server role there.
  return children;
}
