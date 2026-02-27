interface User {
  userId: string;
  role: string;
}

interface Order {
  userId: string;
}

export function canView(user: User, order: Order): boolean {
  if (user.role === "ADMIN") return true;
  if (order.userId === user.userId) return true;
  return false;
}

export function canUpdate(user: User, order: Order): boolean {
  if (user.role === "ADMIN") return true;
  if (order.userId === user.userId) return true;
  return false;
}

export function canDelete(user: User, order: Order): boolean {
  return canUpdate(user, order);
}
