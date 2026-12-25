import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, ArrowLeft, Sprout } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-[75vh] bg-base-100 flex items-center justify-center px-4 py-20 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-primary/10 blur-[110px] pointer-events-none"></div>
      <div className="max-w-md w-full p-8 sm:p-10 rounded-[32px] border border-base-300/40 glass-card text-center space-y-6 relative z-10 animate-fade-in-up">
        <div className="w-20 h-20 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
          <Sprout size={38} />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-accent">404 — Page Not Found</span>
          <h1 className="text-3xl font-extrabold text-base-content font-heading tracking-tight">
            Off the Garden Path
          </h1>
          <p className="text-sm text-base-content/75 leading-relaxed">
            The page you're looking for doesn't exist or has been moved. Let's get you back to our greenhouse collection.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link to="/" className="btn btn-primary flex-1 h-11 rounded-xl btn-premium text-sm font-semibold flex items-center justify-center gap-2">
            <ArrowLeft className="h-4 w-4" /> Back Home
          </Link>
          <Link to="/category" className="btn btn-outline border-base-300 flex-1 h-11 rounded-xl text-sm font-semibold flex items-center justify-center gap-2">
            <Leaf className="h-4 w-4 text-primary" /> Browse Plants
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
