import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Send, X, Sparkles, MessageSquare, ChevronDown, User, Globe, Lightbulb } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  suggestions?: string[];
}

const ROLE_PROMPTS: Record<string, string[]> = {
  farmer: [
    'What can I do with Paddy Straw instead of burning?',
    'వరి గడ్డితో నేను ఏమి చేయవచ్చు? (Telugu)',
    'How much can I earn per ton of cotton stalk?',
    'How to compost agricultural waste easily?',
  ],
  ngo: [
    'Which villages have High Burning Risk this week?',
    'How to organize a residue collection campaign?',
    'Show me total CO2 emissions avoided across monitored villages.',
  ],
  panchayat: [
    'What is Tukkuguda village sustainability score?',
    'How to plan a joint collection drive with local biomass plants?',
    'Show high-risk burning hotspots in Maheshwaram mandal.',
  ],
  industry: [
    'Find available paddy straw supply within 50 km',
    'What is the current market rate per ton for sugarcane bagasse?',
    'How to schedule bulk pickup for 100 tons?',
  ],
  admin: [
    'Summarize system AI prediction confidence logs',
    'Show complaint breakdown across districts',
    'Generate platform impact summary report',
  ],
};

const KNOWLEDGE_RESPONSES: Record<string, string> = {
  paddy: 'Paddy straw is high in cellulose and valuable for biomass power generation, biochar production, and compost. Biomass power plants near Maheshwaram purchase dry paddy straw at ₹1,600 – ₹2,200 per ton. Selling 5 tons avoids ~3.75 tons of CO2 emissions!',
  'వరి': 'వరి గడ్డిని తగలబెట్టకుండా బయోమాస్ పవర్ ప్లాంట్లకు అమ్మడం ద్వారా టన్నుకు ₹1,600 నుండి ₹2,200 వరకు ఆదాయం పొందవచ్చు. ఇది వాతావరణ కాలుష్యాన్ని తగ్గిస్తుంది.',
  risk: 'Current prediction models (XGBoost engine + NASA FIRMS historical data) identify Tukkuguda (82% risk) and Mansanpally (74% risk) as high burning hotspots due to recent paddy harvesting and low rainfall.',
  earn: 'Cotton stalk yields ₹1,800 – ₹2,400 per ton. Paddy straw yields ₹1,500 – ₹2,100 per ton. Biochar-grade dry stalks command up to ₹2,500/ton.',
  compost: 'To compost paddy straw rapidly: 1) Chop straw into 2-3 inch pieces, 2) Mix with cattle dung slurry (ratio 10:1), 3) Keep moisture at 50-60%. Rich organic compost is ready in 45-60 days!',
  sustainability: 'Tukkuguda Gram Panchayat currently holds a Sustainability Score of 82/100, with 1,420 tons of residue diverted and 1,065 tons of CO2 emissions prevented this season.',
  supply: 'We found 3 verified suppliers within 35 km offering 140 tons of Paddy Straw and Cotton Stalks near Maheshwaram and Tukkuguda.',
};

export default function AIAssistantWidget() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [lang, setLang] = useState<'en' | 'te' | 'hi'>('en');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'ai',
      text: `Hello ${user?.name || 'there'}! 👋 I am Nirdhoom AI Assistant. How can I help you with crop residue management, burning risk forecasts, or market pricing today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setIsTyping(true);

    setTimeout(() => {
      let responseText = 'Nirdhoom AI: Agricultural residue can be converted into sustainable income. Please specify your crop type, village location, or required biomass quantity for tailored advice!';
      
      const lower = text.toLowerCase();
      if (lower.includes('paddy') || lower.includes(' straw')) {
        responseText = KNOWLEDGE_RESPONSES['paddy'];
      } else if (lower.includes('వరి')) {
        responseText = KNOWLEDGE_RESPONSES['వరి'];
      } else if (lower.includes('risk') || lower.includes('hotspot') || lower.includes('high')) {
        responseText = KNOWLEDGE_RESPONSES['risk'];
      } else if (lower.includes('earn') || lower.includes('price') || lower.includes('ton')) {
        responseText = KNOWLEDGE_RESPONSES['earn'];
      } else if (lower.includes('compost')) {
        responseText = KNOWLEDGE_RESPONSES['compost'];
      } else if (lower.includes('score') || lower.includes('tukkuguda') || lower.includes('metrics')) {
        responseText = KNOWLEDGE_RESPONSES['sustainability'];
      } else if (lower.includes('supply') || lower.includes('find') || lower.includes('buy')) {
        responseText = KNOWLEDGE_RESPONSES['supply'];
      }

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: responseText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
      setIsTyping(false);
    }, 900);
  };

  const userRole = user?.role || 'farmer';
  const quickPrompts = ROLE_PROMPTS[userRole] || ROLE_PROMPTS['farmer'];

  return (
    <div className="fixed bottom-5 right-5 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="mb-3 w-[92vw] sm:w-[380px] h-[520px] bg-card border border-border/60 rounded-2xl shadow-2xl flex flex-col overflow-hidden backdrop-blur-xl"
          >
            {/* Drawer Header */}
            <div className="p-3.5 bg-gradient-to-r from-primary via-primary/95 to-accent text-primary-foreground flex items-center justify-between shadow-md">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-xs tracking-tight flex items-center gap-1.5">
                    Nirdhoom Rural AI Copilot
                    <Badge variant="outline" className="bg-white/20 text-white border-none text-[9px] px-1.5 py-0">
                      SDG 12/13
                    </Badge>
                  </h3>
                  <p className="text-[10px] text-white/80">Decision Support & Residue Intelligence</p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setLang(lang === 'en' ? 'te' : lang === 'te' ? 'hi' : 'en')}
                  className="px-2 py-0.5 rounded text-[10px] bg-white/20 hover:bg-white/30 text-white font-medium transition"
                  title="Switch Language"
                >
                  <Globe className="w-3 h-3 inline mr-1" />
                  {lang.toUpperCase()}
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded-full hover:bg-white/20 text-white/90 hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chat Body */}
            <div className="flex-1 p-3 overflow-y-auto space-y-3 bg-gradient-to-b from-background via-background/95 to-muted/20">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-end gap-1.5 max-w-[85%]">
                    {msg.sender === 'ai' && (
                      <div className="w-6 h-6 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 mb-1">
                        <Sparkles className="w-3 h-3 text-primary" />
                      </div>
                    )}
                    <div
                      className={`p-3 rounded-2xl text-xs leading-relaxed shadow-sm ${
                        msg.sender === 'user'
                          ? 'bg-primary text-primary-foreground rounded-br-none'
                          : 'bg-card border border-border/60 text-foreground rounded-bl-none'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                  <span className="text-[9px] text-muted-foreground mt-1 px-1">{msg.timestamp}</span>
                </div>
              ))}

              {isTyping && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground p-2">
                  <Bot className="w-4 h-4 text-primary animate-spin" />
                  <span>AI analyzing residue intelligence...</span>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Suggestions Pills */}
            <div className="px-3 py-2 bg-muted/40 border-t border-border/40 space-y-1.5">
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-medium">
                <Lightbulb className="w-3 h-3 text-warning" />
                <span>Suggested for {userRole.toUpperCase()}:</span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => handleSend(prompt)}
                    className="text-[10px] bg-card hover:bg-primary/10 hover:text-primary text-muted-foreground border border-border/60 px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Footer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-2.5 bg-card border-t border-border/60 flex items-center gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Nirdhoom AI in English or Telugu..."
                className="text-xs h-9 bg-background focus-visible:ring-primary/40"
              />
              <Button size="icon" type="submit" className="h-9 w-9 shrink-0 rounded-xl bg-primary hover:bg-primary/90">
                <Send className="w-4 h-4 text-primary-foreground" />
              </Button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      {!isOpen && (
        <motion.button
          onClick={() => setIsOpen(true)}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
          className="h-12 w-12 rounded-full bg-gradient-to-tr from-primary via-primary to-accent text-primary-foreground shadow-2xl flex items-center justify-center border border-white/20 relative group"
        >
          <Bot className="w-6 h-6 group-hover:rotate-12 transition-transform" />
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-accent"></span>
          </span>
        </motion.button>
      )}
    </div>
  );
}
