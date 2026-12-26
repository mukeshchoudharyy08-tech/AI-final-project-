import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { BrandLogo, Button, Card } from '../components/ui/Primitives';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[var(--bn-bg)] text-[var(--bn-text)] flex flex-col items-center justify-center p-6">
      <Card className="max-w-md w-full p-8 text-center space-y-5">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <div className="space-y-1.5">
          <p className="font-mono text-sm text-[var(--bn-gold)]">404 · ROUTE NOT FOUND</p>
          <h1 className="font-display text-2xl font-extrabold">This blueprint doesn&apos;t exist</h1>
          <p className="text-xs text-[var(--bn-text-muted)]">
            The page you&apos;re looking for may have moved or been removed.
          </p>
        </div>
        <div className="flex justify-center gap-3">
          <Link to="/feed">
            <Button>
              <Compass className="w-4 h-4" />
              Back to Home Feed
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
