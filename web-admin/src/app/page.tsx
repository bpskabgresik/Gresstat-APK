'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function HomePage() {
  const [checked, setChecked] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const checkSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        router.replace('/sync');
      } else {
        router.replace('/login');
      }
      setChecked(true);
    };

    checkSession();
  }, [router]);

  if (!checked) {
    return null;
  }

  return null;
}