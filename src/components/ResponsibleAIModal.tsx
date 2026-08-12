import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Brain, Eye, Lock, Scale, HeartHandshake, Leaf, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function ResponsibleAIModal() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="gap-2 border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary font-medium text-xs rounded-full transition-all hover:scale-105"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-primary" />
          <span>Responsible AI & Ethics</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl">
        <DialogHeader className="border-b pb-4">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="bg-success/10 text-success border-success/30 text-[10px]">
              Tomašev et al. (2020) Framework
            </Badge>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 text-[10px]">
              UN SDG 12 & 13
            </Badge>
          </div>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            Responsible AI & Ethical Deployment Architecture
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            How Nirdhoom ensures transparency, human oversight, data privacy, and unbiased decision support for rural communities.
          </p>
        </DialogHeader>

        <div className="space-y-5 pt-4 text-sm">
          {/* Section 1: Core AI Principles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border border-border/50 bg-card/60 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-xs text-primary">
                <Eye className="w-4 h-4" />
                <span>Explainable AI & Confidence Scores</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Every vision prediction (Gemini Vision) and village risk classification (XGBoost engine) presents explicit confidence scores and contributing factors. Recommendations never execute silently.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-border/50 bg-card/60 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-xs text-accent">
                <HeartHandshake className="w-4 h-4" />
                <span>Human-in-the-Loop Oversight</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Low-confidence predictions (&lt;75%) trigger automated flags for field NGO verification. Local Panchayats retain final authority over collection drives and campaign dispatches.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-border/50 bg-card/60 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-xs text-success">
                <Lock className="w-4 h-4" />
                <span>Data Privacy & On-Chain Auditability</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Farmer PII (names, phone numbers, exact land plots) is kept off-chain in encrypted PostgreSQL. Only anonymized cryptographic hashes of carbon diversion events are logged to Cardano.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-border/50 bg-card/60 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-xs text-warning">
                <Scale className="w-4 h-4" />
                <span>Regional Calibration & Fair Pricing</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Deterministic matching engines rank real buyers by price, distance, and quantity. Pricing formulas prevent predatory low-ball bids through market floor price protection.
              </p>
            </div>
          </div>

          {/* Section 2: SDG Alignment Banner */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-primary/10 via-accent/10 to-success/10 border border-primary/20 space-y-2">
            <h4 className="font-semibold text-xs text-foreground flex items-center gap-1.5">
              <Leaf className="w-4 h-4 text-success" />
              <span>UN Sustainable Development Goal Alignment</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center">
              <div className="bg-card/80 p-2 rounded-lg border border-border/30">
                <p className="font-bold text-xs text-primary">SDG 12</p>
                <p className="text-[10px] text-muted-foreground">Responsible Production</p>
              </div>
              <div className="bg-card/80 p-2 rounded-lg border border-border/30">
                <p className="font-bold text-xs text-success">SDG 13</p>
                <p className="text-[10px] text-muted-foreground">Climate Action</p>
              </div>
              <div className="bg-card/80 p-2 rounded-lg border border-border/30">
                <p className="font-bold text-xs text-warning">SDG 2</p>
                <p className="text-[10px] text-muted-foreground">Sustainable Agri</p>
              </div>
              <div className="bg-card/80 p-2 rounded-lg border border-border/30">
                <p className="font-bold text-xs text-accent">SDG 8</p>
                <p className="text-[10px] text-muted-foreground">Decent Rural Work</p>
              </div>
            </div>
          </div>

          {/* Section 3: Paper Reference */}
          <div className="text-[11px] text-muted-foreground bg-muted/40 p-3 rounded-lg flex items-center justify-between gap-2 border">
            <div>
              <span className="font-medium text-foreground">Reference Foundation:</span> Tomašev et al. (2020), <i>Nature Communications</i> — "AI for Social Good: Unlocking the Opportunity for Positive Impact".
            </div>
            <a 
              href="https://doi.org/10.1038/s41467-020-15871-z" 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline shrink-0 font-medium"
            >
              Paper Link <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
