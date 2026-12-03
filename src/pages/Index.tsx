import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import SchemeGeneratorDialog from "@/components/SchemeGeneratorDialog";
import ExamGeneratorDialog from "@/components/ExamGeneratorDialog";
import { BookOpen, CheckCircle, FileDown, Globe, LayoutDashboard, LogIn, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/ThemeToggle";

const features = [
  {
    icon: BookOpen,
    title: "CBC Compliant",
    desc: "Generates schemes aligned with KICD Kenya curriculum standards.",
  },
  {
    icon: Globe,
    title: "Kiswahili Support",
    desc: "Full Swahili language support for Kiswahili subject schemes.",
  },
  {
    icon: CheckCircle,
    title: "Lesson Plans",
    desc: "Generate detailed lesson plans from any scheme row with one click.",
  },
  {
    icon: FileDown,
    title: "PDF & DOCX Export",
    desc: "Export professional documents ready for official use.",
  },
];

const Index = () => {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Accent bar */}
      <div className="h-1.5 w-full flex">
        <div className="flex-1 bg-kenya-green" />
        <div className="flex-1 bg-kenya-red" />
        <div className="flex-1 bg-kenya-gold" />
      </div>

      {/* Top nav */}
      <nav className="flex min-w-0 flex-wrap items-center justify-end gap-1.5 border-b border-border px-3 py-3 sm:gap-2 sm:px-6">
        {!loading && (
          user ? (
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
              <span className="flex max-w-32 min-w-0 items-center gap-1.5 truncate text-xs text-muted-foreground sm:max-w-56 sm:text-sm">
                <User className="h-4 w-4 shrink-0" />
                {user.user_metadata?.full_name || user.email}
              </span>
              <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")} className="gap-1.5 px-2 sm:px-3" aria-label="Dashboard">
                <LayoutDashboard className="h-4 w-4 shrink-0" /> <span className="hidden sm:inline">Dashboard</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={signOut} className="gap-1.5 px-2 sm:px-3" aria-label="Sign out">
                <LogOut className="h-4 w-4 shrink-0" /> <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          ) : (
            <Button variant="outline" size="sm" onClick={() => navigate("/auth")} className="gap-1.5 px-2 sm:px-3" aria-label="Sign in">
              <LogIn className="h-4 w-4 shrink-0" /> <span className="hidden sm:inline">Sign In</span>
            </Button>
          )
        )}
        <ThemeToggle />
      </nav>

      {/* Hero */}
      <header className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center sm:px-6 sm:py-20">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-xs font-medium text-secondary-foreground">
          🇰🇪 KICD CBC Curriculum Tool
        </div>
        <h1 className="max-w-3xl font-serif text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl md:text-6xl">
          Schemer
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
          Generate professional, CBC-compliant Schemes of Work and Lesson Plans in seconds. Built for Kenyan teachers, by educators.
        </p>
        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          {loading ? (
            <span className="text-sm text-muted-foreground">Checking sign-in…</span>
          ) : user ? (
            <>
              <SchemeGeneratorDialog />
              <ExamGeneratorDialog />
            </>
          ) : (
            <Button size="lg" onClick={() => navigate("/auth")} className="gap-2">
              <LogIn className="w-4 h-4" /> Sign in to generate
            </Button>
          )}
        </div>
      </header>

      {/* Features */}
      <section className="bg-card border-t border-border px-6 py-16">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f) => (
            <div key={f.title} className="text-center space-y-2">
              <div className="mx-auto w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-sm">{f.title}</h3>
              <p className="text-xs text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-6 text-center text-xs text-muted-foreground border-t border-border">
        Schemer — CBC Scheme of Work & Lesson Plan Generator • Aligned with KICD Standards
      </footer>
    </div>
  );
};

export default Index;
