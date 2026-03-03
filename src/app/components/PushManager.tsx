"use client";

import { useEffect, useRef } from "react";
import { PushNotifications } from "@capacitor/push-notifications";
import { Capacitor } from "@capacitor/core";
import { supabase } from "@/lib/supabase/client";
import { authService } from "@/lib/auth";

/**
 * PushManager - Maneja Notificaciones y Compartir desde el sistema.
 */
export default function PushManager() {
    const initialized = useRef(false);

    useEffect(() => {
        if (initialized.current) return;

        const isNative = Capacitor.isNativePlatform();
        if (isNative) {
            initialized.current = true;
            console.log("PushManager Native Ready...");

            // --- 1. SISTEMA DE COMPARTIR (SHARE TARGET) ---
            import("@capgo/capacitor-share-target").then((mod: any) => {
                const target = mod.ShareTarget || mod.CapacitorShareTarget;
                if (target) {
                    const processShareData = (data: any) => {
                        console.log("Processing Shared Content:", JSON.stringify(data));
                        // Extraemos el texto/URL de TikTok u otras apps (texts[0], text o url)
                        const finalContent = data?.text || data?.url || (data?.texts && data.texts[0]) || "";

                        if (finalContent) {
                            // SI ES UN LINK DE SPOTIFY JAM, REDIRIGIMOS AL HOME CON EL PARÁMETRO
                            if (finalContent.includes("spotify.com") && finalContent.includes("/jam/")) {
                                console.log("Spotify Jam detected, redirecting to Home with Jam URL");
                                window.location.assign(`/?jamUrl=${encodeURIComponent(finalContent)}`);
                                return;
                            }

                            const redirectUrl = `/create?intentInfo=${encodeURIComponent(finalContent)}`;
                            console.log("Redirecting to OPA Create Page:", redirectUrl);
                            window.location.assign(redirectUrl);
                        }
                    };

                    // Escuchar eventos si la app ya está abierta
                    target.removeAllListeners();
                    target.addListener("appShareTargetReceived", (data: any) => {
                        console.log("Share Event: appShareTargetReceived");
                        processShareData(data);
                    });

                    // Escuchar nombre alternativo del evento detectado en Logcat
                    target.addListener("shareReceived" as any, (data: any) => {
                        console.log("Share Event: shareReceived");
                        processShareData(data);
                    });

                    // --- RECUPERACIÓN DE ARRANQUE EN FRÍO (Cold Start) ---
                    const checkColdStart = async () => {
                        try {
                            // Verificamos si la función existe antes de llamarla
                            if (typeof target.getShareTarget === 'function') {
                                const data = await target.getShareTarget();
                                console.log("Checking for 'cold start' share data:", JSON.stringify(data));
                                if (data && (data.text || data.url || data.texts)) {
                                    processShareData(data);
                                    return true;
                                }
                            } else {
                                console.log("getShareTarget is not a function on this plugin instance");
                            }
                        } catch (e) {
                            // Solo logeamos el error, no mostramos pantalla de error de Next.js
                            console.log("Silent catch: share data check failed or empty.");
                        }
                        return false;
                    };

                    // Reintento preventivo con tiempos ajustados
                    [500, 1500, 3000].forEach(delay => {
                        setTimeout(checkColdStart, delay);
                    });
                }
            });

            // --- 2. NOTIFICACIONES PUSH ---
            const pushTimer = setTimeout(() => {
                setupPush();
            }, 1000);

            // --- 3. SINCRONIZACIÓN DE TOKEN (Auth) ---
            const syncInterval = setInterval(async () => {
                try {
                    const pending = localStorage.getItem("pending_fcm_token");
                    if (pending) {
                        const user = await authService.getUser();
                        if (user?.id) {
                            const { error } = await supabase.from("user_devices").upsert({
                                user_id: user.id,
                                fcm_token: pending,
                                platform: Capacitor.getPlatform(),
                                last_active_at: new Date().toISOString()
                            }, { onConflict: 'fcm_token' });
                            if (!error) localStorage.removeItem("pending_fcm_token");
                        }
                    }
                } catch (e) {
                    console.error("Sync interval error:", e);
                }
            }, 10000);

            return () => {
                clearTimeout(pushTimer);
                clearInterval(syncInterval);
            };
        }
    }, []);

    const setupPush = async () => {
        try {
            let perm = await PushNotifications.checkPermissions();
            if (perm.receive === "prompt" || (perm.receive as any) === "default") {
                perm = await PushNotifications.requestPermissions();
            }

            if (perm.receive === "granted") {
                await PushNotifications.register();
                // No borramos listeners inmediatamente para no matar a los de Share Target si comparten el mismo bus
                // await PushNotifications.removeAllListeners(); 

                PushNotifications.addListener("registration", async (token) => {
                    const user = await authService.getUser();
                    if (user?.id) {
                        await supabase.from("user_devices").upsert({
                            user_id: user.id,
                            fcm_token: token.value,
                            platform: Capacitor.getPlatform(),
                            last_active_at: new Date().toISOString()
                        }, { onConflict: 'fcm_token' });
                    } else {
                        localStorage.setItem("pending_fcm_token", token.value);
                    }
                });

                PushNotifications.addListener("pushNotificationActionPerformed", (notif) => {
                    const { data } = notif.notification;
                    if (data?.url) window.location.assign(data.url);
                });
            }
        } catch (e) {
            console.error("Push Error Init:", e);
        }
    };

    return null;
}
