import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { dismissToast, markRead, useAlerts } from '../services/alerts';

export default function AlertToast() {
  const { toast } = useAlerts();
  const navigate = useNavigate();
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(dismissToast, 8000);
    return () => clearTimeout(id);
  }, [toast]);

  return (
    <div role="status" className="fixed z-[1040] inset-x-3 bottom-[84px] lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-[384px]">
      {toast && (
        <div className="flex items-start gap-2 bg-ink text-white rounded-xl shadow-modal p-4 animate-slide-up">
          <button className="flex-1 text-left" onClick={() => { markRead([toast.id]); dismissToast(); navigate(toast.path); }}>
            <span className="block font-semibold">{toast.title}</span>
            <span className="block mt-0.5 text-sm text-white/85">{toast.body}</span>
          </button>
          <button onClick={dismissToast} aria-label="Dismiss" className="p-1.5 -m-1 rounded-lg hover:bg-white/15"><X size={18} /></button>
        </div>
      )}
    </div>
  );
}
