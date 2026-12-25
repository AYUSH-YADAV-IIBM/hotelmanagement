import { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  CameraOff,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { resolveQRSession } from '../../services/foodcraftDb';
import { isSupabaseConfigured } from '../../lib/supabase';

const READER_ID = 'foodcraft-qr-reader';

/** Extracts ?token= or ?table= from a scanned URL, or falls back to raw token string. */
function parseScannedQR(rawText) {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return { token: null, tableCode: null };

  try {
    const parsed = new URL(trimmed);
    const token = parsed.searchParams.get('token');
    const tableCode = parsed.searchParams.get('table');
    if (token || tableCode) return { token, tableCode };
  } catch {
    // Not a full URL — check query-style or raw token
    if (trimmed.includes('token=')) {
      const params = new URLSearchParams(trimmed.split('?')[1] || trimmed);
      return { token: params.get('token'), tableCode: params.get('table') };
    }
  }

  // Raw opaque token (reject obvious whitespace / invalid strings)
  if (/^[a-zA-Z0-9_-]{6,128}$/.test(trimmed)) {
    return { token: trimmed, tableCode: null };
  }

  return { token: null, tableCode: null };
}

function friendlyCameraError(err) {
  const msg = String(err?.message || err || '').toLowerCase();
  if (msg.includes('permission') || msg.includes('notallowed') || msg.includes('denied')) {
    return 'Camera permission was denied. Please allow camera access in your browser settings and try again.';
  }
  if (msg.includes('notfound') || msg.includes('no video') || msg.includes('device') || msg.includes('requested device')) {
    return 'No camera was found on this device. You can still scan the QR code with your phone camera app or pick a table manually.';
  }
  if (msg.includes('secure') || msg.includes('https')) {
    return 'Camera access requires a secure HTTPS connection (or localhost during testing).';
  }
  return 'Could not start the camera. Please close any other app using the camera and try again.';
}

export function QRScannerPage() {
  const navigate = useNavigate();
  const scannerRef = useRef(null);
  const handledScanRef = useRef(false);

  // 'idle' | 'starting' | 'scanning' | 'validating' | 'success' | 'error'
  const [phase, setPhase] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [matchInfo, setMatchInfo] = useState(null);

  const isSecure =
    typeof window === 'undefined' ||
    window.isSecureContext ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // Ignore cleanup errors if stream already ended
    } finally {
      scannerRef.current = null;
    }
  }, []);

  // Always stop camera stream when leaving page or unmounting
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleDecoded = useCallback(
    async (decodedText) => {
      if (handledScanRef.current) return;
      handledScanRef.current = true;

      await stopCamera();
      setPhase('validating');
      setErrorMsg('');

      const { token, tableCode } = parseScannedQR(decodedText);
      if (!token && !tableCode) {
        setPhase('error');
        setErrorMsg('This QR code does not belong to a valid table menu.');
        return;
      }

      if (!isSupabaseConfigured) {
        setPhase('error');
        setErrorMsg('QR validation requires Supabase connection.');
        return;
      }

      try {
        const res = await resolveQRSession({ token, tableCode });
        if (!res.valid) {
          setPhase('error');
          setErrorMsg(res.reason || 'This QR code is invalid or has been rotated.');
          return;
        }

        setMatchInfo({
          restaurantName: res.restaurant.name,
          tableCode: res.table.code,
          qrToken: res.qrToken,
        });
        setPhase('success');

        setTimeout(() => {
          navigate(`/qr?token=${encodeURIComponent(res.qrToken)}`, { replace: true });
        }, 900);
      } catch (err) {
        setPhase('error');
        setErrorMsg(err?.message || 'Could not verify this QR code right now. Please try again.');
      }
    },
    [navigate, stopCamera]
  );

  const startCamera = async () => {
    setErrorMsg('');
    setMatchInfo(null);
    handledScanRef.current = false;

    if (!isSecure) {
      setPhase('error');
      setErrorMsg('Browser camera access requires HTTPS (or localhost). Please open this site over HTTPS.');
      return;
    }

    setPhase('starting');

    // Wait a tick so the reader DOM node is mounted
    await new Promise((r) => setTimeout(r, 80));

    try {
      // Load html5-qrcode only when the user explicitly starts the camera
      const { Html5Qrcode } = await import('html5-qrcode');
      const instance = new Html5Qrcode(READER_ID, { verbose: false });
      scannerRef.current = instance;

      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          handleDecoded(decodedText);
        },
        () => {
          // Ignore per-frame decode misses while scanning
        }
      );

      setPhase('scanning');
    } catch (err) {
      await stopCamera();
      setPhase('error');
      setErrorMsg(friendlyCameraError(err));
    }
  };

  const handleCloseCamera = async () => {
    await stopCamera();
    setPhase('idle');
    setErrorMsg('');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5EBDD] text-[#292724]">
      <Navbar />

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#542D26] hover:text-[#254638]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <h1 className="mt-3 font-display text-3xl font-semibold text-[#292724]">
            Scan QR Code
          </h1>
          <p className="mt-1.5 text-sm text-[#6C655B]">
            Point your camera at the QR sticker on your table to open the menu and order.
          </p>
        </div>

        <Card className="overflow-hidden border-[#542D26]/12 bg-white p-5 sm:p-6">
          {/* Camera Reader Container */}
          <div
            className={`relative mx-auto overflow-hidden rounded-xl border-2 border-[#254638]/25 bg-[#1C1B19] ${
              phase === 'scanning' || phase === 'starting' ? 'block' : 'hidden'
            }`}
          >
            <div id={READER_ID} className="min-h-[280px] w-full" />
            {phase === 'starting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#1C1B19]/90 text-sm text-[#F5EBDD]">
                <Loader2 className="h-6 w-6 animate-spin text-[#C87932]" />
                <span>Opening camera...</span>
              </div>
            )}
          </div>

          {/* Idle State (Permission NOT requested automatically!) */}
          {phase === 'idle' && (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#254638]/10 text-[#254638]">
                <Camera className="h-8 w-8" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-[#292724]">
                Ready to Scan Your Table QR
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[#6C655B]">
                We only ask for camera permission after you click the button below. The rear camera is preferred on mobile devices.
              </p>
              <Button variant="primary" size="lg" className="mt-6" onClick={startCamera}>
                <Camera className="h-4.5 w-4.5" />
                Start Camera
              </Button>
            </div>
          )}

          {/* Validating State */}
          {phase === 'validating' && (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#254638]" />
              <p className="text-sm font-medium text-[#292724]">
                Checking QR code with restaurant system...
              </p>
            </div>
          )}

          {/* Success State */}
          {phase === 'success' && matchInfo && (
            <div className="py-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#254638]/12 text-[#254638]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-display text-2xl font-semibold text-[#292724]">
                Table {matchInfo.tableCode} Verified
              </h2>
              <p className="mt-1 text-sm text-[#6C655B]">
                Opening menu for <strong>{matchInfo.restaurantName}</strong>...
              </p>
            </div>
          )}

          {/* Error State */}
          {phase === 'error' && (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#B91C1C]/10 text-[#B91C1C]">
                <AlertTriangle className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-[#292724]">
                Could Not Scan QR Code
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[#6C655B]">{errorMsg}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button variant="primary" size="md" onClick={startCamera}>
                  <RotateCcw className="h-4 w-4" />
                  Scan Again
                </Button>
                <Button variant="outline" size="md" onClick={handleCloseCamera}>
                  Close Camera
                </Button>
              </div>
            </div>
          )}

          {/* Active Camera Controls */}
          {(phase === 'scanning' || phase === 'starting') && (
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button variant="outline" size="md" onClick={handleCloseCamera}>
                <CameraOff className="h-4 w-4" />
                Close Camera
              </Button>
            </div>
          )}

          {/* HTTPS / Browser Note */}
          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#542D26]/10 bg-[#F5EBDD] p-3.5 text-xs text-[#542D26]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#254638]" />
            <span>
              Browser camera access generally requires <strong>HTTPS</strong> (or <strong>localhost</strong>). You can also scan any table QR directly with your phone&apos;s built-in camera app.
            </span>
          </div>
        </Card>

        <div className="mt-5 text-center">
          <Link to="/qr?table=T-01" className="text-xs font-semibold text-[#254638] hover:underline">
            Prefer not to use camera? Open table menu manually
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
