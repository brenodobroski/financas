import {
  Banknote,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  Coffee,
  CreditCard,
  Droplets,
  Dumbbell,
  Film,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Music,
  PawPrint,
  PiggyBank,
  Pill,
  Plane,
  Receipt,
  Repeat,
  Shield,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Tag,
  TrendingUp,
  Tv,
  Users,
  Utensils,
  Wallet,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'

export interface CategoryIconOption {
  key: string
  label: string
  icon: LucideIcon
}

export const DEFAULT_CATEGORY_ICON = 'tag'

export const CATEGORY_ICONS: CategoryIconOption[] = [
  { key: 'tag', label: 'Padrão', icon: Tag },
  { key: 'utensils', label: 'Alimentação', icon: Utensils },
  { key: 'shopping-cart', label: 'Mercado', icon: ShoppingCart },
  { key: 'coffee', label: 'Café / Lanche', icon: Coffee },
  { key: 'shopping-bag', label: 'Compras', icon: ShoppingBag },
  { key: 'shirt', label: 'Roupas', icon: Shirt },
  { key: 'home', label: 'Moradia', icon: Home },
  { key: 'zap', label: 'Energia', icon: Zap },
  { key: 'droplets', label: 'Água', icon: Droplets },
  { key: 'wifi', label: 'Internet', icon: Wifi },
  { key: 'smartphone', label: 'Celular', icon: Smartphone },
  { key: 'tv', label: 'Streaming / TV', icon: Tv },
  { key: 'repeat', label: 'Assinaturas', icon: Repeat },
  { key: 'car', label: 'Carro', icon: Car },
  { key: 'fuel', label: 'Combustível', icon: Fuel },
  { key: 'bus', label: 'Transporte', icon: Bus },
  { key: 'plane', label: 'Viagem', icon: Plane },
  { key: 'heart-pulse', label: 'Saúde', icon: HeartPulse },
  { key: 'pill', label: 'Farmácia', icon: Pill },
  { key: 'dumbbell', label: 'Academia', icon: Dumbbell },
  { key: 'gamepad', label: 'Lazer / Jogos', icon: Gamepad2 },
  { key: 'film', label: 'Cinema', icon: Film },
  { key: 'music', label: 'Música', icon: Music },
  { key: 'graduation-cap', label: 'Educação', icon: GraduationCap },
  { key: 'book-open', label: 'Livros', icon: BookOpen },
  { key: 'laptop', label: 'Tecnologia', icon: Laptop },
  { key: 'wrench', label: 'Manutenção', icon: Wrench },
  { key: 'paw-print', label: 'Pet', icon: PawPrint },
  { key: 'users', label: 'Família', icon: Users },
  { key: 'gift', label: 'Presentes', icon: Gift },
  { key: 'shield', label: 'Seguro', icon: Shield },
  { key: 'receipt', label: 'Impostos / Contas', icon: Receipt },
  { key: 'credit-card', label: 'Cartão', icon: CreditCard },
  { key: 'briefcase', label: 'Salário / Trabalho', icon: Briefcase },
  { key: 'banknote', label: 'Dinheiro', icon: Banknote },
  { key: 'wallet', label: 'Carteira', icon: Wallet },
  { key: 'trending-up', label: 'Renda extra / Invest.', icon: TrendingUp },
  { key: 'piggy-bank', label: 'Reserva', icon: PiggyBank },
]

const ICON_MAP = new Map<string, LucideIcon>(
  CATEGORY_ICONS.map((entry) => [entry.key, entry.icon]),
)

export function getCategoryIcon(name?: string | null): LucideIcon {
  if (!name) return Tag
  return ICON_MAP.get(name) ?? Tag
}

interface CategoryIconProps {
  name?: string | null
  className?: string
  strokeWidth?: number
}

export function CategoryIcon({ name, className = 'h-4 w-4', strokeWidth }: CategoryIconProps) {
  const Icon = getCategoryIcon(name)
  return <Icon className={className} strokeWidth={strokeWidth} />
}