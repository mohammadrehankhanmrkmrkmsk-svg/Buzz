import React, { useState, useEffect } from 'react';
import { 
  Home, 
  Search, 
  PlusSquare, 
  MessageCircle, 
  User, 
  Sparkles, 
  LogOut,
  ChevronRight,
  Camera,
  History,
  Settings,
  Grid,
  Menu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  auth, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  db,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  handleFirestoreError,
  OperationType
} from './lib/firebase';
import { 
  doc, 
  setDoc, 
  getDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { cn } from './lib/utils';
import type { UserProfile, Post } from './types';
import { buzzAi } from './services/ai';
import { 
  collection,
  query, 
  orderBy, 
  limit, 
  onSnapshot,
  addDoc,
  where
} from 'firebase/firestore';

// Page Components
const ChatListPage = ({ onSelectChat }: { onSelectChat: (chatId: string) => void }) => {
  return (
    <div className="pt-16 p-4 h-full overflow-y-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl">Messages</h1>
        <div className="w-10 h-10 rounded-full bg-zinc-900 flex items-center justify-center">
          <PlusSquare size={20} />
        </div>
      </div>
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} onClick={() => onSelectChat(`chat-${i}`)} className="flex items-center gap-4 p-3 hover:bg-zinc-900 rounded-2xl cursor-pointer transition-colors border border-transparent hover:border-zinc-800">
            <div className="relative">
              <img src={`https://picsum.photos/seed/user-${i}/100/100`} className="w-14 h-14 rounded-full" alt="User" referrerPolicy="no-referrer" />
              <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 border-2 border-black rounded-full"></div>
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-center">
                <span className="font-bold">Buzz User {i}</span>
                <span className="text-xs text-zinc-500">2m ago</span>
              </div>
              <p className="text-sm text-zinc-400 line-clamp-1">Hey, did you see the new AI feature? It's buzzin!</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const CreatePage = ({ user, onComplete }: { user: UserProfile, onComplete: () => void }) => {
  const [content, setContent] = useState('');
  const [type, setType] = useState<'text' | 'photo' | 'reel'>('text');
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const handlePost = async () => {
    if (!content.trim()) return;
    try {
      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorName: user.displayName,
        authorPhoto: user.photoURL,
        type,
        content,
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
      });
      onComplete();
    } catch (e) {
      console.error(e);
    }
  };

  const getAiHelp = async () => {
    if (!content.trim()) return;
    setIsSuggesting(true);
    const suggestions = await buzzAi.generateCaption(content);
    setAiSuggestions(suggestions);
    setIsSuggesting(false);
  };

  const handleEnhance = async () => {
    if (!content.trim()) return;
    setIsSuggesting(true);
    const enhanced = await buzzAi.enhancePost(content);
    setContent(enhanced);
    setIsSuggesting(false);
  };

  return (
    <div className="pt-16 p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl">Create Buzz</h1>
        <button 
          onClick={handlePost}
          disabled={!content.trim()}
          className="bg-primary px-6 py-2 rounded-full font-bold disabled:opacity-50"
        >
          Buzz It
        </button>
      </div>

      <div className="flex gap-2 mb-6">
        {(['text', 'photo', 'reel'] as const).map((t) => (
          <button 
            key={t}
            onClick={() => setType(t)}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-bold capitalize transition-all",
              type === t ? "bg-white text-black" : "bg-zinc-900 text-zinc-500"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="relative">
        <textarea 
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={type === 'text' ? "What's the buzz?" : "Write a caption..."}
          className="w-full h-40 bg-zinc-900 rounded-3xl p-4 text-lg outline-none border border-zinc-800 focus:border-primary/50 transition-all resize-none mb-4"
        />
        <button 
          onClick={handleEnhance}
          disabled={!content.trim() || isSuggesting}
          className="absolute right-4 bottom-8 glass p-2 rounded-full text-primary hover:scale-110 transition-transform disabled:opacity-50"
          title="Enhance with AI"
        >
          <Sparkles size={20} className={isSuggesting ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="space-y-4">
        <button 
          onClick={getAiHelp}
          disabled={!content.trim() || isSuggesting}
          className="w-full flex items-center justify-center gap-2 text-accent font-bold text-sm bg-accent/10 px-4 py-3 rounded-2xl border border-accent/20 hover:bg-accent/20 transition-all"
        >
          {isSuggesting ? <span className="animate-pulse">AI Thinking...</span> : <><Sparkles size={16} /> Get Smart Suggestions</>}
        </button>

        {aiSuggestions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {aiSuggestions.map((s, i) => (
              <button 
                key={i}
                onClick={() => setContent(s)}
                className="bg-zinc-900 border border-zinc-800 p-2 rounded-lg text-xs text-zinc-400 hover:text-white transition-all text-left"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Page Components (Stubbed for now, will implement full ones next)
const ChatView = ({ chatId, user, onBack }: { chatId: string, user: UserProfile, onBack: () => void }) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(50)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return unsubscribe;
  }, [chatId]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const text = input.trim();
    setInput('');
    await addDoc(collection(db, 'chats', chatId, 'messages'), {
      senderId: user.uid,
      text,
      createdAt: serverTimestamp(),
    });
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black flex flex-col">
      <div className="h-16 flex items-center px-4 gap-4 glass">
        <button onClick={onBack} className="w-10 h-10 rounded-full flex items-center justify-center bg-zinc-900">
          <ChevronRight className="rotate-180" />
        </button>
        <div className="flex items-center gap-3">
          <img src={`https://picsum.photos/seed/${chatId}/100/100`} className="w-10 h-10 rounded-full" alt="User" referrerPolicy="no-referrer" />
          <h2 className="font-bold">Buzz User</h2>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m) => (
          <div key={m.id} className={cn("max-w-[80%] p-3 rounded-2xl", m.senderId === user.uid ? "ml-auto bg-primary text-white rounded-tr-none" : "bg-zinc-800 rounded-tl-none")}>
            {m.text}
          </div>
        ))}
      </div>
      <div className="p-4 safe-bottom">
        <div className="flex items-center gap-2 p-2 bg-zinc-900 rounded-2xl border border-zinc-800">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type a message..." 
            className="flex-1 bg-transparent p-2 outline-none" 
          />
          <button onClick={handleSend} className="bg-primary p-2 rounded-xl">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

interface PostProps {
  post: Post;
}

const PostComponent: React.FC<PostProps> = ({ post }) => {
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);

  const handleAiBoost = async () => {
    if (isSummarizing) return;
    setIsSummarizing(true);
    const summary = await buzzAi.summarizePost(post.content);
    setAiSummary(summary);
    setIsSummarizing(false);
  };

  return (
    <div className="h-full min-h-full snap-start relative flex flex-col justify-center bg-black border-b border-zinc-900">
      {post.type !== 'text' && (
        <img 
          src={post.mediaUrl || `https://picsum.photos/seed/${post.id}/1080/1920`} 
          alt="Post" 
          className="absolute inset-0 w-full h-full object-cover opacity-60"
          referrerPolicy="no-referrer"
        />
      )}
      
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40 pointer-events-none"></div>

      <div className="absolute bottom-20 left-4 right-16 pointer-events-auto">
        <div className="flex items-center gap-2 mb-3">
          <img src={post.authorPhoto || `https://picsum.photos/seed/${post.authorId}/100/100`} className="w-10 h-10 rounded-full border-2 border-primary" alt="Avatar" referrerPolicy="no-referrer" />
          <div>
            <h3 className="font-bold text-lg">@{post.authorName || 'buzzuser'}</h3>
            <span className="text-[10px] text-zinc-400 uppercase tracking-tighter">Buzz {post.type}</span>
          </div>
        </div>
        <p className={cn(
          "text-sm leading-relaxed mb-4",
          post.type === 'text' ? "text-2xl font-display italic" : "line-clamp-3 opacity-90"
        )}>
          {post.content}
        </p>

        <AnimatePresence>
          {aiSummary && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="bg-accent/20 border border-accent/30 rounded-2xl p-3 mb-4 text-xs text-accent italic"
            >
              <div className="flex items-center gap-2 mb-1 not-italic font-bold uppercase tracking-widest text-[10px]">
                <Sparkles size={10} /> AI Summary
              </div>
              "{aiSummary}"
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-2">
          <div className="bg-primary/20 text-primary px-3 py-1 rounded-full text-[10px] font-black border border-primary/30 flex items-center gap-1 uppercase">
            <Sparkles size={10} /> Buzzing Now
          </div>
        </div>
      </div>

      <div className="absolute right-4 bottom-24 flex flex-col gap-6 pointer-events-auto items-center">
        <div className="flex flex-col items-center">
          <button className="w-12 h-12 rounded-full glass flex items-center justify-center mb-1 group hover:scale-110 transition-transform">
            <LogOut className="text-white w-6 h-6 rotate-180 group-active:text-primary" />
          </button>
          <span className="text-xs font-bold">{post.likesCount || 0}</span>
        </div>
        <div className="flex flex-col items-center">
          <button className="w-12 h-12 rounded-full glass flex items-center justify-center mb-1 hover:scale-110 transition-transform">
            <MessageCircle className="w-6 h-6" />
          </button>
          <span className="text-xs font-bold">{post.commentsCount || 0}</span>
        </div>
        <div className="flex flex-col items-center">
          <button 
            onClick={handleAiBoost}
            className={cn(
              "w-12 h-12 rounded-full glass flex items-center justify-center hover:scale-110 transition-transform",
              isSummarizing && "animate-pulse"
            )}
          >
            <Sparkles className={cn("w-6 h-6", aiSummary ? "text-accent fill-accent" : "text-zinc-400")} />
          </button>
          <span className="text-[10px] uppercase font-bold text-accent mt-1 text-center">
            {isSummarizing ? '...' : 'AI Boost'}
          </span>
        </div>
      </div>
    </div>
  );
};

const StoriesBar = ({ user }: { user: UserProfile }) => {
  const [showViewer, setShowViewer] = useState<number | null>(null);

  return (
    <>
      <div className="flex items-center gap-4 overflow-x-auto h-24 px-4 border-b border-zinc-900 hide-scrollbar bg-black/40 backdrop-blur-sm">
        <div className="flex flex-col items-center gap-1 flex-shrink-0">
          <div className="relative group cursor-pointer">
            <div className="w-16 h-16 rounded-full border-2 border-zinc-800 p-0.5 group-hover:scale-110 transition-transform">
              <img src={user.photoURL} className="w-full h-full rounded-full object-cover" alt="You" referrerPolicy="no-referrer" />
            </div>
            <button className="absolute bottom-0 right-0 bg-primary rounded-full w-5 h-5 flex items-center justify-center border-2 border-black">
              <PlusSquare size={12} className="text-white" />
            </button>
          </div>
          <span className="text-[10px] text-zinc-500 font-medium tracking-tighter">Your Story</span>
        </div>
        
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} onClick={() => setShowViewer(i)} className="flex flex-col items-center gap-1 flex-shrink-0 cursor-pointer group">
            <div className="w-16 h-16 rounded-full p-0.5 bg-gradient-to-tr from-yellow-400 via-orange-500 to-primary group-hover:scale-110 transition-transform">
              <div className="w-full h-full rounded-full border-2 border-black overflow-hidden bg-zinc-900">
                <img 
                  src={`https://picsum.photos/seed/story-${i}/400/800`} 
                  className="w-full h-full object-cover" 
                  alt="Story" 
                  referrerPolicy="no-referrer" 
                />
              </div>
            </div>
            <span className="text-[10px] text-zinc-300 font-medium line-clamp-1 max-w-[64px]">friend_{i}</span>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {showViewer !== null && (
          <motion.div 
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed inset-0 z-[100] bg-zinc-950 flex flex-col"
          >
            <div className="absolute top-4 left-4 right-4 z-10 flex gap-1">
              <div className="h-0.5 bg-white/30 flex-1 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 5, ease: "linear" }}
                  onAnimationComplete={() => setShowViewer(null)}
                  className="h-full bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-6 mt-4 z-10">
              <div className="flex items-center gap-3">
                <img src={`https://picsum.photos/seed/story-${showViewer}/100/100`} className="w-10 h-10 rounded-full border border-white/20" alt="Avatar" />
                <span className="font-bold">friend_{showViewer}</span>
              </div>
              <button onClick={() => setShowViewer(null)} className="p-2 glass rounded-full">
                <ChevronRight size={20} className="rotate-90" />
              </button>
            </div>

            <div className="flex-1 relative overflow-hidden">
              <img 
                src={`https://picsum.photos/seed/story-${showViewer}/1080/1920`} 
                className="w-full h-full object-cover" 
                alt="Story Content" 
              />
            </div>
            
            <div className="p-6 safe-bottom flex gap-4">
              <input type="text" placeholder="Send a message..." className="flex-1 glass p-4 rounded-full text-sm outline-none" />
              <button className="glass p-4 rounded-full"><Sparkles /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

const FeedPage = ({ user }: { user: UserProfile }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(10));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const feedPosts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
      setPosts(feedPosts);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Sparkles className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-black">
      <div className="flex flex-col h-full overflow-y-auto snap-y snap-mandatory hide-scrollbar">
        {/* Stories at the top of the scroll container */}
        <div className="snap-start min-h-[96px] mt-14">
          <StoriesBar user={user} />
        </div>
        
        {posts.length === 0 ? (
          <div className="snap-start h-[calc(100vh-140px)] flex flex-col items-center justify-center p-8 text-center bg-black">
            <Sparkles className="w-16 h-16 text-zinc-800 mb-4" />
            <h2 className="text-2xl font-bold mb-2">No buzz yet.</h2>
            <p className="text-zinc-500">Be the first to create some hype!</p>
          </div>
        ) : (
          posts.map((post) => (
            <PostComponent key={post.id} post={post} />
          ))
        )}
      </div>
    </div>
  );
};

const ExplorePage = () => (
  <div className="p-4 pt-16 h-full overflow-y-auto">
    <div className="flex items-center gap-2 mb-6 p-3 bg-zinc-900 rounded-2xl border border-zinc-800">
      <Search className="text-zinc-500" />
      <input type="text" placeholder="Search Buzz..." className="bg-transparent border-none outline-none w-full" />
    </div>
    <div className="grid grid-cols-3 gap-1">
      {Array.from({ length: 18 }).map((_, i) => (
        <div key={i} className="aspect-square bg-zinc-800 overflow-hidden">
          <img src={`https://picsum.photos/seed/explore-${i}/500/500`} alt="GridItem" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        </div>
      ))}
    </div>
  </div>
);

const AIAssistant = () => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'model', text: string }[]>([
    { role: 'model', text: 'Buzzing! I am your AI assistant. How can I help you create, connect, or explore today?' }
  ]);
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    
    setIsTyping(true);
    const history = messages.map(m => ({ 
      role: m.role, 
      parts: [{ text: m.text }] 
    }));
    const response = await buzzAi.generateResponse(userMsg, history);
    setMessages(prev => [...prev, { role: 'model', text: response }]);
    setIsTyping(false);
  };

  return (
    <div className="p-4 pt-16 h-full flex flex-col">
      <div className="mb-6">
        <h1 className="text-4xl flex items-center gap-3">
          Buzz AI <Sparkles className="text-primary fill-primary animate-pulse" />
        </h1>
        <p className="text-zinc-400 mt-2">I can help you write posts, generate captions, or just chat.</p>
      </div>
      <div className="flex-1 bg-zinc-900/50 rounded-3xl p-4 overflow-y-auto mb-4 border border-zinc-800 flex flex-col gap-4">
        {messages.map((m, i) => (
          <div key={i} className={cn("flex gap-3 max-w-[85%]", m.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto")}>
            <div className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
              m.role === 'model' ? "bg-primary" : "bg-zinc-700"
            )}>
              {m.role === 'model' ? <Sparkles size={14} className="text-white" /> : <User size={14} className="text-white" />}
            </div>
            <div className={cn(
              "p-3 rounded-2xl",
              m.role === 'model' ? "bg-zinc-800 rounded-tl-none" : "bg-primary text-white rounded-tr-none"
            )}>
              {m.text}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <Sparkles size={14} className="animate-pulse text-white" />
            </div>
            <div className="bg-zinc-800 p-3 rounded-2xl rounded-tl-none animate-pulse">
              Generating...
            </div>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 p-2 bg-zinc-900 rounded-2xl border border-zinc-800 mb-2">
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask AI anything..." 
          className="flex-1 bg-transparent p-2 outline-none" 
        />
        <button 
          onClick={handleSend}
          disabled={!input.trim() || isTyping}
          className="bg-primary p-2 rounded-xl disabled:opacity-50"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

const AuthScreen = ({ onLogin, error, storedAccounts }: { onLogin: (method: 'google' | 'email' | 'phone') => void, error: string | null, storedAccounts: UserProfile[] }) => {
  const [method, setMethod] = useState<'options' | 'email' | 'phone'>('options');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [verificationId, setVerificationId] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async () => {
    setLoading(true);
    try {
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const setupRecaptcha = () => {
    if ((window as any).recaptchaVerifier) return;
    (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      'size': 'invisible'
    });
  };

  const handlePhoneStart = async () => {
    setLoading(true);
    try {
      setupRecaptcha();
      const verifier = (window as any).recaptchaVerifier;
      const result = await signInWithPhoneNumber(auth, phoneNumber, verifier);
      setVerificationId(result);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneVerify = async () => {
    setLoading(true);
    try {
      if (verificationId) {
        await verificationId.confirm(otp);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAccountClick = async (account: UserProfile) => {
    // In a real app, we'd use a saved token. Here we'll just prompt them to log in again with that method.
    // Or if we're feeling fancy, we can store which provider they used.
    onLogin('google'); // Defaulting to google for stored accounts for this demo
  };

  return (
    <div className="h-screen w-full flex flex-col items-center justify-center bg-black p-6 overflow-y-auto">
      <div className="mb-8 text-center">
        <div className="relative inline-block mb-4">
          <h1 className="text-7xl font-display font-black italic tracking-tighter text-primary">BUZZ</h1>
          <Sparkles className="absolute -top-4 -right-4 w-10 h-10 text-accent fill-accent animate-bounce" />
        </div>
        <p className="text-zinc-400 text-lg">Your all-in-one social universe.</p>
      </div>

      <div className="w-full max-w-sm flex flex-col gap-4">
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-2xl text-sm text-center mb-2">
            {error}
          </div>
        )}

        {storedAccounts.length > 0 && method === 'options' && (
          <div className="mb-6">
            <h3 className="text-[10px] uppercase font-black text-zinc-600 mb-3 tracking-widest text-center">Continue as</h3>
            <div className="space-y-2">
              {storedAccounts.map(acc => (
                <button 
                  key={acc.uid}
                  onClick={() => handleAccountClick(acc)}
                  className="w-full bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between group hover:border-primary/50 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <img src={acc.photoURL} className="w-10 h-10 rounded-full border border-zinc-700" alt="Avatar" />
                    <div className="text-left">
                      <div className="font-bold">@{acc.username}</div>
                      <div className="text-[10px] text-zinc-500">{acc.email}</div>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-zinc-700 group-hover:text-primary" />
                </button>
              ))}
            </div>
          </div>
        )}

        {method === 'options' && (
          <div className="space-y-3">
            <button 
              onClick={() => onLogin('google')}
              className="w-full bg-white text-black font-bold py-4 rounded-full flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all outline-none"
            >
              <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
              Join with Google
            </button>
            <button 
              onClick={() => setMethod('email')}
              className="w-full glass text-white font-bold py-4 rounded-full flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all outline-none"
            >
              <MessageCircle className="w-5 h-5" />
              Email & Password
            </button>
            <button 
              onClick={() => setMethod('phone')}
              className="w-full glass text-white font-bold py-4 rounded-full flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all outline-none"
            >
              <User className="w-5 h-5" />
              Phone Number
            </button>
          </div>
        )}

        {method === 'email' && (
          <div className="flex flex-col gap-4">
            <input 
              type="email" 
              placeholder="Email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 p-4 rounded-2xl outline-none focus:border-primary/50" 
            />
            <input 
              type="password" 
              placeholder="Password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 p-4 rounded-2xl outline-none focus:border-primary/50" 
            />
            <button 
              onClick={handleEmailAuth}
              disabled={loading}
              className="w-full bg-primary text-white font-bold py-4 rounded-full hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : isRegistering ? 'Sign Up' : 'Sign In'}
            </button>
            <button onClick={() => setIsRegistering(!isRegistering)} className="text-zinc-500 text-sm">
              {isRegistering ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
            </button>
            <button onClick={() => setMethod('options')} className="text-zinc-500 text-sm">Back to all methods</button>
          </div>
        )}

        {method === 'phone' && (
          <div className="flex flex-col gap-4">
            {!verificationId ? (
              <>
                <input 
                  type="tel" 
                  placeholder="+1234567890" 
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 p-4 rounded-2xl outline-none focus:border-primary/50" 
                />
                <div id="recaptcha-container"></div>
                <button 
                  onClick={handlePhoneStart}
                  disabled={loading || !phoneNumber}
                  className="w-full bg-primary text-white font-bold py-4 rounded-full hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                >
                  {loading ? 'Sending SMS...' : 'Send SMS Code'}
                </button>
              </>
            ) : (
              <>
                <input 
                  type="text" 
                  placeholder="Enter OTP" 
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 p-4 rounded-2xl outline-none focus:border-primary/50" 
                />
                <button 
                  onClick={handlePhoneVerify}
                  className="w-full bg-primary text-white font-bold py-4 rounded-full hover:scale-[1.02] active:scale-95 transition-all"
                >
                  Verify OTP
                </button>
              </>
            )}
            <button onClick={() => setMethod('options')} className="text-zinc-500 text-sm">Back to all methods</button>
          </div>
        )}

        <div className="text-center mt-4">
          <p className="text-xs text-zinc-600 px-8">By joining Buzz, you agree to our terms of hype and privacy.</p>
        </div>
      </div>
    </div>
  );
};

const ProfilePage = ({ user, storedAccounts, onOpenSettings }: { user: UserProfile, storedAccounts: UserProfile[], onOpenSettings: () => void }) => {
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'posts'),
      where('authorId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setUserPosts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post)));
      setLoading(false);
    });
    return unsubscribe;
  }, [user.uid]);

  return (
    <div className="pt-16 h-full flex flex-col bg-black overflow-y-auto hide-scrollbar">
      {/* Header */}
      <div className="px-4 mb-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight">{user.username}</h2>
            <ChevronRight size={16} className="rotate-90 text-zinc-600" />
          </div>
          <div className="flex gap-5">
            <PlusSquare size={24} className="hover:text-primary transition-colors cursor-pointer" />
            <button onClick={onOpenSettings}>
              <Menu size={24} className="hover:text-primary transition-colors cursor-pointer" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-8 mb-6">
          <div className="relative">
            <div className="w-20 h-20 rounded-full p-1 bg-gradient-to-tr from-yellow-400 via-orange-500 to-primary">
              <img src={user.photoURL} alt="Profile" className="w-full h-full rounded-full border-2 border-black object-cover" referrerPolicy="no-referrer" />
            </div>
            <button className="absolute bottom-0 right-0 bg-primary text-white p-1 rounded-full border-2 border-black group active:scale-95 transition-all">
              <PlusSquare size={12} />
            </button>
          </div>
          <div className="flex gap-6 flex-1 justify-around">
             <div className="text-center"><span className="font-bold block">{userPosts.length}</span> <span className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Posts</span></div>
             <div className="text-center"><span className="font-bold block">{user.followersCount}</span> <span className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Followers</span></div>
             <div className="text-center"><span className="font-bold block">{user.followingCount}</span> <span className="text-[10px] text-zinc-500 uppercase font-black tracking-widest">Following</span></div>
          </div>
        </div>

        <div className="mb-6">
          <h3 className="font-bold text-sm tracking-tight">{user.displayName}</h3>
          <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{user.bio || 'No bio yet.'}</p>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-6">
          <button className="bg-zinc-900 py-2 rounded-xl text-xs font-black uppercase tracking-widest border border-zinc-800 hover:bg-zinc-800 transition-colors">Edit Profile</button>
          <button className="bg-zinc-900 py-2 rounded-xl text-xs font-black uppercase tracking-widest border border-zinc-800 hover:bg-zinc-800 transition-colors">Share Profile</button>
        </div>
      </div>

      {/* Grid Tabs */}
      <div className="flex border-t border-zinc-900">
        <button className="flex-1 py-3 flex justify-center border-b-2 border-white">
          <Grid size={20} />
        </button>
        <button className="flex-1 py-3 flex justify-center text-zinc-600">
          <Camera size={20} />
        </button>
        <button className="flex-1 py-3 flex justify-center text-zinc-600">
          <User size={20} />
        </button>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-3 gap-0.5 mt-0.5 pb-20">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-square bg-zinc-900 animate-pulse" />
          ))
        ) : userPosts.length === 0 ? (
          <div className="col-span-3 py-20 flex flex-col items-center justify-center text-zinc-600">
            <Camera size={48} className="mb-4 opacity-20" />
            <p className="text-sm font-bold uppercase tracking-widest opacity-40">No Posts Yet</p>
          </div>
        ) : (
          userPosts.map((post) => (
            <div key={post.id} className="aspect-square bg-zinc-900 relative group overflow-hidden">
              {post.type === 'text' ? (
                <div className="w-full h-full p-2 flex items-center justify-center text-[8px] text-center italic bg-zinc-800/50 leading-tight">
                  "{post.content.substring(0, 50)}..."
                </div>
              ) : (
                <img 
                  src={post.mediaUrl || `https://picsum.photos/seed/${post.id}/300/300`} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                  alt="User Post" 
                  referrerPolicy="no-referrer"
                />
              )}
              {post.type === 'reel' && (
                <div className="absolute top-1 right-1">
                  <Sparkles size={12} className="text-white fill-primary" />
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const SettingsOverlay = ({ user, storedAccounts, onClose }: { user: UserProfile, storedAccounts: UserProfile[], onClose: () => void }) => {
  return (
    <motion.div 
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed inset-0 z-[100] bg-black flex flex-col"
    >
      <div className="h-16 flex items-center px-4 border-b border-zinc-900 gap-4">
        <button onClick={onClose} className="p-2 -ml-2 text-zinc-400 hover:text-white">
          <ChevronRight size={24} className="rotate-180" />
        </button>
        <h2 className="text-lg font-bold">Settings and stability</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-8">
        <section>
          <h3 className="text-[10px] uppercase font-black text-zinc-600 mb-4 tracking-widest pl-1">Your Account</h3>
          <div className="bg-zinc-950/50 rounded-2xl border border-zinc-900 overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-zinc-900">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full p-0.5 bg-primary/20">
                  <img src={user.photoURL} className="w-full h-full rounded-full border border-zinc-800" alt="Avatar" />
                </div>
                <div>
                  <div className="text-sm font-bold">@{user.username}</div>
                  <div className="text-[10px] text-zinc-500">Active Profile</div>
                </div>
              </div>
              <Sparkles size={16} className="text-primary" />
            </div>
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-4 pl-1">
            <h3 className="text-[10px] uppercase font-black text-zinc-600 tracking-widest">Multi-Account System</h3>
            <span className="text-[8px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-black uppercase">Beta</span>
          </div>
          <div className="bg-zinc-950/50 rounded-2xl border border-zinc-900 overflow-hidden divide-y divide-zinc-900">
            {storedAccounts.map(acc => (
              <div key={acc.uid} className="p-4 flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <img src={acc.photoURL} alt="Saved" className={cn("w-8 h-8 rounded-full border", acc.uid === user.uid ? "border-primary" : "border-zinc-800")} />
                  <span className={cn("text-sm font-medium", acc.uid === user.uid ? "text-white" : "text-zinc-500")}>
                    @{acc.username} {acc.uid === user.uid && '(Active)'}
                  </span>
                </div>
                {acc.uid === user.uid ? (
                  <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                    <Sparkles size={10} className="text-white" />
                  </div>
                ) : (
                  <button 
                    onClick={() => signOut(auth)}
                    className="text-[10px] uppercase font-black text-primary hover:underline"
                  >
                    Switch
                  </button>
                )}
              </div>
            ))}
            <button 
              onClick={() => signOut(auth)}
              className="w-full p-4 flex items-center gap-3 text-primary hover:bg-primary/5 transition-colors"
            >
              <div className="w-8 h-8 rounded-full border border-dashed border-primary/50 flex items-center justify-center">
                <PlusSquare size={16} />
              </div>
              <span className="text-sm font-bold">Add New Buzz Account</span>
            </button>
          </div>
        </section>

        <section>
          <h3 className="text-[10px] uppercase font-black text-zinc-600 mb-4 tracking-widest pl-1">Safety & Privacy</h3>
          <div className="bg-zinc-950/50 rounded-2xl border border-zinc-900 overflow-hidden divide-y divide-zinc-900">
            <button className="w-full p-4 text-left text-sm font-medium flex items-center justify-between group">
              <span>Account Privacy</span>
              <ChevronRight size={16} className="text-zinc-700 group-hover:text-white transition-colors" />
            </button>
            <button className="w-full p-4 text-left text-sm font-medium flex items-center justify-between group">
              <span>Password and Security</span>
              <ChevronRight size={16} className="text-zinc-700 group-hover:text-white transition-colors" />
            </button>
          </div>
        </section>

        <button 
          onClick={() => signOut(auth)}
          className="w-full py-4 rounded-2xl bg-zinc-900/50 border border-red-500/10 text-red-500 font-black uppercase text-xs tracking-widest hover:bg-red-500/10 transition-all mb-10"
        >
          Log Out of @{user.username}
        </button>
      </div>
    </motion.div>
  );
};

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'explore' | 'create' | 'messages' | 'profile' | 'ai'>('home');
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [storedAccounts, setStoredAccounts] = useState<UserProfile[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('buzz_accounts');
    if (saved) {
      try {
        setStoredAccounts(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse accounts', e);
      }
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const userRef = doc(db, 'users', currentUser.uid);
        try {
          const userSnap = await getDoc(userRef);
          let userData: UserProfile;
          
          if (!userSnap.exists()) {
            userData = {
              uid: currentUser.uid,
              displayName: currentUser.displayName || 'Anonymous Buzz',
              username: currentUser.email?.split('@')[0].replace(/[^a-zA-Z0-9]/g, '') || 'buzzuser',
              email: currentUser.email || '',
              photoURL: currentUser.photoURL || `https://picsum.photos/seed/${currentUser.uid}/200/200`,
              bio: 'New Buzz user',
              followersCount: 0,
              followingCount: 0,
              createdAt: serverTimestamp() as any,
            };
            await setDoc(userRef, userData);
          } else {
            userData = userSnap.data() as UserProfile;
          }
          
          setUser(userData);
          
          // Update local accounts list
          setStoredAccounts(prev => {
            const exists = prev.find(a => a.uid === userData.uid);
            const newList = exists ? prev.map(a => a.uid === userData.uid ? userData : a) : [...prev, userData];
            localStorage.setItem('buzz_accounts', JSON.stringify(newList));
            return newList;
          });

        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}`);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async (method: 'google' | 'email' | 'phone') => {
    if (isAuthenticating) return;
    setAuthError(null);
    setIsAuthenticating(true);
    try {
      if (method === 'google') {
        await signInWithPopup(auth, googleProvider);
      }
    } catch (error: any) {
      console.error('Login failed:', error);
      if (error.code === 'auth/popup-closed-by-user') {
        setAuthError('The login window was closed. Please try again.');
      } else if (error.code === 'auth/cancelled-by-user' || error.code === 'auth/cancelled-popup-request') {
        setAuthError('Login was cancelled. Please try again.');
      } else if (error.code === 'auth/popup-blocked') {
        setAuthError('The login popup was blocked. Please allow popups.');
      } else {
        setAuthError('Failed to sign in. Please check your internet.');
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-black">
        <Sparkles className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onLogin={handleLogin} error={authError} storedAccounts={storedAccounts} />;
  }

  return (
    <div className="h-screen w-full bg-black text-white flex flex-col overflow-hidden select-none">
      {/* Top Header (Tab Specific) */}
      <div className="fixed top-0 left-0 right-0 z-50 px-4 h-14 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
        <div className="flex flex-col pointer-events-auto">
          <h2 className="text-2xl font-display">
            {activeTab === 'home' && 'Buzz'}
            {activeTab === 'explore' && 'Explore'}
            {activeTab === 'ai' && 'AI Assistant'}
            {activeTab === 'profile' && 'Profile'}
            {activeTab === 'messages' && 'Messages'}
          </h2>
          {activeTab === 'home' && (
            <div className="flex items-center gap-1 overflow-hidden h-4">
              <motion.div 
                animate={{ y: [0, -16, -32, -48, 0] }}
                transition={{ repeat: Infinity, duration: 10, ease: "linear" }}
                className="text-[10px] text-primary font-bold uppercase tracking-widest whitespace-nowrap"
              >
                <div className="h-4">#Trending: AI Revolution</div>
                <div className="h-4">#Trending: Buzz Launches</div>
                <div className="h-4">#Trending: Space Explorers</div>
                <div className="h-4">#Trending: Web3 Vibez</div>
              </motion.div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3 pointer-events-auto">
          <button 
            onClick={() => setActiveTab('ai')}
            className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center transition-all",
              activeTab === 'ai' ? "bg-accent text-black" : "glass text-white"
            )}
          >
            <Sparkles className="w-5 h-5" />
          </button>
          <button className="glass w-10 h-10 rounded-full flex items-center justify-center">
            <Search className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="h-full w-full"
          >
            {activeTab === 'home' && <FeedPage user={user} />}
            {activeTab === 'explore' && <ExplorePage />}
            {activeTab === 'create' && <CreatePage user={user} onComplete={() => setActiveTab('home')} />}
            {activeTab === 'ai' && <AIAssistant />}
            {activeTab === 'messages' && <ChatListPage onSelectChat={(id) => setSelectedChatId(id)} />}
            {activeTab === 'profile' && (
              <ProfilePage 
                user={user} 
                storedAccounts={storedAccounts} 
                onOpenSettings={() => setShowSettings(true)} 
              />
            )}
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {showSettings && (
            <SettingsOverlay 
              user={user} 
              storedAccounts={storedAccounts} 
              onClose={() => setShowSettings(false)} 
            />
          )}
        </AnimatePresence>

        {selectedChatId && (
          <ChatView 
            chatId={selectedChatId} 
            user={user} 
            onBack={() => setSelectedChatId(null)} 
          />
        )}
      </div>

      {/* Bottom Navigation Bar */}
      <nav className="h-16 flex items-center justify-around glass bg-black/60 border-t border-white/5 safe-bottom z-50">
        <NavButton active={activeTab === 'home'} onClick={() => setActiveTab('home')} icon={<Home />} label="Home" />
        <NavButton active={activeTab === 'explore'} onClick={() => setActiveTab('explore')} icon={<Search />} label="Explore" />
        <NavButton active={activeTab === 'create'} onClick={() => setActiveTab('create')} icon={<PlusSquare className="text-primary" />} label="Post" />
        <NavButton active={activeTab === 'messages'} onClick={() => setActiveTab('messages')} icon={<MessageCircle />} label="Chats" />
        <NavButton active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} icon={<User />} label="Profile" />
      </nav>
    </div>
  );
}

function NavButton({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center gap-1 w-full transition-all duration-300",
        active ? "text-primary scale-110" : "text-zinc-500 hover:text-white"
      )}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
      {active && (
        <motion.div 
          layoutId="nav-dot"
          className="w-1 h-1 bg-primary rounded-full absolute -top-1"
        />
      )}
    </button>
  );
}
