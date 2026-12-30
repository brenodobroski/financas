import type { ComponentType } from 'react'
import {
  Apple,
  ArrowDownLeft,
  Award,
  Baby,
  BadgeDollarSign,
  BadgePercent,
  Banknote,
  Bed,
  Beef,
  Beer,
  Bike,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Cake,
  Calculator,
  CalendarCheck,
  Car,
  CircleDollarSign,
  Coffee,
  Coins,
  CreditCard,
  Croissant,
  DollarSign,
  Droplets,
  Dumbbell,
  Film,
  Flame,
  Fuel,
  Gamepad2,
  Gem,
  Gift,
  Globe,
  GraduationCap,
  Hammer,
  HandCoins,
  Heart,
  HeartPulse,
  Home,
  Key,
  Landmark,
  Laptop,
  MapPin,
  Music,
  Package,
  PawPrint,
  Percent,
  PiggyBank,
  Pill,
  Pizza,
  Plane,
  Receipt,
  RefreshCw,
  Repeat,
  Rocket,
  Sandwich,
  Scissors,
  Shield,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sofa,
  Sparkles,
  Stethoscope,
  Store,
  Tag,
  Target,
  Ticket,
  TrendingUp,
  Trophy,
  Truck,
  Tv,
  Umbrella,
  Users,
  Utensils,
  UtensilsCrossed,
  Wallet,
  Wifi,
  Wine,
  Wrench,
  Zap,
} from 'lucide-react'
import type { TipoLancamento } from '../types/finance'

export interface IconComponentProps {
  className?: string
  strokeWidth?: number
}

export type CategoryIconComponent = ComponentType<IconComponentProps>

/**
 * Ícone customizado de pão francês / padaria (compatível com traço Lucide).
 */
function PaoIcon({ className = 'h-4 w-4', strokeWidth = 2 }: IconComponentProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 14c0-4.4 4-8 9-8s9 3.6 9 8v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2Z" />
      <path d="m8 8.5 2 3" />
      <path d="m12 7.5 2 3" />
      <path d="m16 8.5 1.5 2.5" />
    </svg>
  )
}

/**
 * Ícone customizado de moto / delivery (compatível com traço Lucide).
 */
function MotoIcon({ className = 'h-4 w-4', strokeWidth = 2 }: IconComponentProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="5.5" cy="15.5" r="3" />
      <circle cx="18.5" cy="15.5" r="3" />
      <path d="M13 6h2.5l3 9.5" />
      <path d="M5.5 15.5h5l2.5-5h4" />
      <path d="M4.5 11h6l2.5-2h3.5" />
    </svg>
  )
}

export interface CategoryIconOption {
  key: string
  label: string
  icon: CategoryIconComponent
  tipos: TipoLancamento[]
}

export const DEFAULT_CATEGORY_ICON = 'tag'

export const CATEGORY_ICONS: CategoryIconOption[] = [
  // Comum (padrão)
  { key: 'tag', label: 'Padrão', icon: Tag, tipos: ['gasto', 'entrada'] },

  // === GASTOS: Alimentação, Padaria, Delivery ===
  { key: 'bread', label: 'Pão / Padaria', icon: PaoIcon, tipos: ['gasto'] },
  { key: 'croissant', label: 'Padaria / Café', icon: Croissant, tipos: ['gasto'] },
  { key: 'motorcycle', label: 'Moto / Delivery', icon: MotoIcon, tipos: ['gasto'] },
  { key: 'package', label: 'Encomendas / Delivery', icon: Package, tipos: ['gasto', 'entrada'] },
  { key: 'utensils', label: 'Alimentação', icon: Utensils, tipos: ['gasto'] },
  { key: 'utensils-crossed', label: 'Restaurante', icon: UtensilsCrossed, tipos: ['gasto'] },
  { key: 'shopping-cart', label: 'Mercado', icon: ShoppingCart, tipos: ['gasto'] },
  { key: 'coffee', label: 'Café / Lanche', icon: Coffee, tipos: ['gasto'] },
  { key: 'sandwich', label: 'Lanche / Sanduíche', icon: Sandwich, tipos: ['gasto'] },
  { key: 'pizza', label: 'Pizza / Fast food', icon: Pizza, tipos: ['gasto'] },
  { key: 'cake', label: 'Doces / Bolos', icon: Cake, tipos: ['gasto', 'entrada'] },
  { key: 'beef', label: 'Açougue / Carne', icon: Beef, tipos: ['gasto'] },
  { key: 'apple', label: 'Hortifruti / Feira', icon: Apple, tipos: ['gasto'] },
  { key: 'beer', label: 'Bar / Bebidas', icon: Beer, tipos: ['gasto'] },
  { key: 'wine', label: 'Vinho / Adega', icon: Wine, tipos: ['gasto'] },

  // === GASTOS: Compras e Pessoal ===
  { key: 'shopping-bag', label: 'Compras', icon: ShoppingBag, tipos: ['gasto'] },
  { key: 'store', label: 'Loja / Comércio', icon: Store, tipos: ['gasto', 'entrada'] },
  { key: 'shirt', label: 'Roupas', icon: Shirt, tipos: ['gasto'] },
  { key: 'scissors', label: 'Salão / Barbearia', icon: Scissors, tipos: ['gasto'] },
  { key: 'sparkles', label: 'Beleza / Extra', icon: Sparkles, tipos: ['gasto', 'entrada'] },

  // === GASTOS: Casa e Contas Fixas ===
  { key: 'home', label: 'Moradia / Aluguel', icon: Home, tipos: ['gasto', 'entrada'] },
  { key: 'key', label: 'Aluguel / Chaves', icon: Key, tipos: ['gasto'] },
  { key: 'zap', label: 'Energia', icon: Zap, tipos: ['gasto'] },
  { key: 'droplets', label: 'Água', icon: Droplets, tipos: ['gasto'] },
  { key: 'flame', label: 'Gás', icon: Flame, tipos: ['gasto'] },
  { key: 'wifi', label: 'Internet', icon: Wifi, tipos: ['gasto'] },
  { key: 'smartphone', label: 'Celular', icon: Smartphone, tipos: ['gasto'] },
  { key: 'tv', label: 'Streaming / TV', icon: Tv, tipos: ['gasto'] },
  { key: 'sofa', label: 'Móveis / Casa', icon: Sofa, tipos: ['gasto'] },
  { key: 'hammer', label: 'Reforma / Obra', icon: Hammer, tipos: ['gasto'] },
  { key: 'wrench', label: 'Manutenção', icon: Wrench, tipos: ['gasto'] },
  { key: 'repeat', label: 'Assinaturas / Recorrente', icon: Repeat, tipos: ['gasto', 'entrada'] },

  // === GASTOS: Transporte e Viagens ===
  { key: 'car', label: 'Carro', icon: Car, tipos: ['gasto', 'entrada'] },
  { key: 'fuel', label: 'Combustível', icon: Fuel, tipos: ['gasto'] },
  { key: 'bike', label: 'Bicicleta / Mobilidade', icon: Bike, tipos: ['gasto'] },
  { key: 'bus', label: 'Transporte público', icon: Bus, tipos: ['gasto'] },
  { key: 'truck', label: 'Frete / Mudança', icon: Truck, tipos: ['gasto'] },
  { key: 'map-pin', label: 'Estacionamento / Local', icon: MapPin, tipos: ['gasto'] },
  { key: 'plane', label: 'Viagem / Passagem', icon: Plane, tipos: ['gasto'] },
  { key: 'bed', label: 'Hotel / Hospedagem', icon: Bed, tipos: ['gasto'] },
  { key: 'globe', label: 'Exterior / Câmbio', icon: Globe, tipos: ['gasto'] },

  // === GASTOS: Saúde, Família, Lazer, Educação ===
  { key: 'heart-pulse', label: 'Saúde / Plano', icon: HeartPulse, tipos: ['gasto'] },
  { key: 'stethoscope', label: 'Consultas / Médico', icon: Stethoscope, tipos: ['gasto'] },
  { key: 'pill', label: 'Farmácia', icon: Pill, tipos: ['gasto'] },
  { key: 'dumbbell', label: 'Academia', icon: Dumbbell, tipos: ['gasto'] },
  { key: 'gamepad', label: 'Lazer / Jogos', icon: Gamepad2, tipos: ['gasto'] },
  { key: 'film', label: 'Cinema / Filmes', icon: Film, tipos: ['gasto'] },
  { key: 'music', label: 'Música / Show', icon: Music, tipos: ['gasto'] },
  { key: 'ticket', label: 'Eventos / Ingressos', icon: Ticket, tipos: ['gasto'] },
  { key: 'umbrella', label: 'Lazer / Praia', icon: Umbrella, tipos: ['gasto'] },
  { key: 'graduation-cap', label: 'Educação / Cursos', icon: GraduationCap, tipos: ['gasto'] },
  { key: 'book-open', label: 'Livros', icon: BookOpen, tipos: ['gasto'] },
  { key: 'laptop', label: 'Tecnologia / Freela', icon: Laptop, tipos: ['gasto', 'entrada'] },
  { key: 'paw-print', label: 'Pet', icon: PawPrint, tipos: ['gasto'] },
  { key: 'baby', label: 'Filhos / Bebê', icon: Baby, tipos: ['gasto'] },
  { key: 'users', label: 'Família / Pessoal', icon: Users, tipos: ['gasto', 'entrada'] },
  { key: 'heart', label: 'Doações / Apoio', icon: Heart, tipos: ['gasto'] },
  { key: 'gift', label: 'Presentes / Bônus', icon: Gift, tipos: ['gasto', 'entrada'] },

  // === GASTOS: Financeiro / Impostos ===
  { key: 'shield', label: 'Seguro / Proteção', icon: Shield, tipos: ['gasto'] },
  { key: 'receipt', label: 'Impostos / Contas', icon: Receipt, tipos: ['gasto', 'entrada'] },
  { key: 'credit-card', label: 'Cartão', icon: CreditCard, tipos: ['gasto'] },
  { key: 'percent', label: 'Juros / Taxas', icon: Percent, tipos: ['gasto', 'entrada'] },
  { key: 'calculator', label: 'Contabilidade / Taxas', icon: Calculator, tipos: ['gasto', 'entrada'] },

  // === ENTRADAS: Trabalho, Rendimentos, Receitas ===
  { key: 'briefcase', label: 'Salário / Trabalho', icon: Briefcase, tipos: ['entrada'] },
  { key: 'banknote', label: 'Dinheiro / Espécie', icon: Banknote, tipos: ['entrada'] },
  { key: 'wallet', label: 'Carteira / Recebimento', icon: Wallet, tipos: ['entrada'] },
  { key: 'dollar-sign', label: 'Pagamento recebido', icon: DollarSign, tipos: ['entrada'] },
  { key: 'circle-dollar-sign', label: 'Receita / Caixa', icon: CircleDollarSign, tipos: ['entrada'] },
  { key: 'badge-dollar-sign', label: 'Bônus / Comissão', icon: BadgeDollarSign, tipos: ['entrada'] },
  { key: 'badge-percent', label: 'Cashback / Desconto', icon: BadgePercent, tipos: ['entrada'] },
  { key: 'trending-up', label: 'Investimentos / Rend.', icon: TrendingUp, tipos: ['entrada'] },
  { key: 'coins', label: 'Dividendos / Moedas', icon: Coins, tipos: ['entrada'] },
  { key: 'landmark', label: 'Renda fixa / Banco', icon: Landmark, tipos: ['entrada'] },
  { key: 'piggy-bank', label: 'Reserva / Poupança', icon: PiggyBank, tipos: ['entrada'] },
  { key: 'hand-coins', label: 'Reembolso / Retorno', icon: HandCoins, tipos: ['entrada'] },
  { key: 'building-2', label: 'Empresa / Pró-labore', icon: Building2, tipos: ['entrada'] },
  { key: 'arrow-down-left', label: 'Transferência recebida', icon: ArrowDownLeft, tipos: ['entrada'] },
  { key: 'refresh-cw', label: 'Estorno / Restituição', icon: RefreshCw, tipos: ['entrada'] },
  { key: 'calendar-check', label: '13º / Férias', icon: CalendarCheck, tipos: ['entrada'] },
  { key: 'award', label: 'Prêmio / Reconhecimento', icon: Award, tipos: ['entrada'] },
  { key: 'trophy', label: 'Meta / Premiação', icon: Trophy, tipos: ['entrada'] },
  { key: 'rocket', label: 'Projeto / Renda extra', icon: Rocket, tipos: ['entrada'] },
  { key: 'gem', label: 'Lucro / Valorização', icon: Gem, tipos: ['entrada'] },
  { key: 'target', label: 'Resgate de meta', icon: Target, tipos: ['entrada'] },
]

const ICON_MAP = new Map<string, CategoryIconComponent>(
  CATEGORY_ICONS.map((entry) => [entry.key, entry.icon]),
)

export function getCategoryIconsByTipo(tipo: TipoLancamento): CategoryIconOption[] {
  return CATEGORY_ICONS.filter((entry) => entry.tipos.includes(tipo))
}

export function getCategoryIcon(name?: string | null): CategoryIconComponent {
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