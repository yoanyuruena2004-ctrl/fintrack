import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Zap, Layers, RefreshCw, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

const ONBOARDING_KEY = 'fintrack:onboarded'

const slides = [
  {
    Icon: Zap,
    title: 'Registra en 3 taps',
    text:
      'Nuestro botón flotante te permite añadir un gasto o ingreso en menos de 3 segundos. Sin teclados pequeños ni menús enredados.',
    color: 'text-primary bg-primary/15',
  },
  {
    Icon: Layers,
    title: 'Categorías que ya conoces',
    text:
      'Comida 🍔, Transporte 🚌, Salario 💼... Vienen 9 listas para usar. Crea las tuyas si quieres.',
    color: 'text-income bg-income/15',
  },
  {
    Icon: RefreshCw,
    title: 'Sincroniza entre dispositivos',
    text:
      'Lo que registras en tu iPhone aparece en tu computador en segundos. Y funciona offline gracias a la PWA.',
    color: 'text-expense bg-expense/15',
  },
] as const

export default function OnboardingPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)

  function next() {
    if (step < slides.length - 1) {
      setStep((s) => s + 1)
    } else {
      finish()
    }
  }

  function skip() {
    finish()
  }

  function finish() {
    localStorage.setItem(ONBOARDING_KEY, String(Date.now()))
    navigate('/', { replace: true })
  }

  const slide = slides[step]
  const { Icon } = slide

  return (
    <main
      className="min-h-screen flex flex-col p-6 relative overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 80% 50% at 50% 100%, hsl(244 60% 25%), transparent), var(--background)',
      }}
    >
      {/* Header — botón saltar */}
      <header className="flex justify-end pt-2">
        <Button variant="ghost" size="sm" onClick={skip}>
          Saltar
        </Button>
      </header>

      {/* Slide */}
      <section className="flex-1 flex flex-col items-center justify-center text-center max-w-sm mx-auto">
        <div
          className={`w-24 h-24 rounded-3xl flex items-center justify-center mb-8 ${slide.color}`}
        >
          <Icon className="w-12 h-12" strokeWidth={2} />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight mb-4">
          {slide.title}
        </h1>
        <p className="text-muted-foreground leading-relaxed">{slide.text}</p>
      </section>

      {/* Indicador de pasos */}
      <div className="flex items-center justify-center gap-2 mb-8">
        {slides.map((_, i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === step ? 'bg-primary w-8' : 'bg-muted w-1.5'
            }`}
          />
        ))}
      </div>

      {/* Acción */}
      <Button size="lg" onClick={next} className="w-full max-w-sm mx-auto">
        {step === slides.length - 1 ? 'Empezar' : 'Siguiente'}
        <ChevronRight className="size-4" />
      </Button>
    </main>
  )
}

/** Helper para que el HomePage decida si redirigir aquí. */
export function shouldShowOnboarding(): boolean {
  return !localStorage.getItem(ONBOARDING_KEY)
}
