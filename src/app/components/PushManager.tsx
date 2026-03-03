"use client";

import { useEffect, useRef } from "react";
import { PushNotifications } from "@capacitor/push-notifications";
import { Capacitor } from "@capacitor/core";
import { supabase } from "@/lib/supabase/client";
import { authService } from "@/lib/auth";

/**
 * PushManager handles Push Notifications and Share Target intents.
 */
export default function PushManager() {
    const initialized = useRef(false);

    useEffect(() => {
        if (initialized.current) return;

        const isNative = Capacitor.isNativePlatform();

        if (isNative) {
            initialized.current = true;
            console.log("PushManager Native Init...");

            // --- 1. SHARE TARGET (IMMEDIATE) ---
            // We load this immediately because intents can happen during app cold start
            import("@capgo/capacitor-share-target").then((mod: any) => {
                const target = mod.ShareTarget || mod.CapacitorShareTarget;
                if (target) {
                    // Remove existing listeners to avoid duplicates on hot-reload
                    target.removeAllListeners();

                    target.addListener("appShareTargetReceived", (data: any) => {
                        console.log("Share Target Received:", data);
                        const sharedText = data?.text || data?.url || "";
                        if (sharedText) {
                            // Redirect to create page with the shared intent info
                            window.location.href = `/create?intentInfo=${encodeURIComponent(sharedText)}`;
                        }
                    });

                    // Proactive check: Some platforms send the intent on cold start before the listener is ready
                    target.getShareTarget().then((data: any) => {
                        if (data && (data.text || data.url)) {
                            const sharedText = data.text || data.url;
                            window.location.href = `/create?intentInfo=${encodeURIComponent(sharedText)}`;
                        }
                    }).catch((e: any) => console.log("No initial share data found."));
                }
            });

            // --- 2. PUSH NOTIFICATIONS (WITH SLIGHT DELAY FOR STABILITY) ---
            const pushTimer = setTimeout(() => {
                initializePushNotifications();
            }, 1000);

            // --- 3. TOKEN SYNC INTERVAL (GUEST -> AUTH) ---
            const syncInterval = setInterval(async () => {
                const pendingToken = localStorage.getItem("pending_fcm_token");
                if (pendingToken) {
                    const user = await authService.getUser();
                    if (user?.id) {
                        const { error } = await supabase.from("user_devices").upsert({
                            user_id: user.id,
                            fcm_token: pendingToken,
                            platform: Capacitor.getPlatform(),
                            last_active_at: new Date().toISOString()
                        }, { onConflict: 'fcm_token' });

                        if (!error) localStorage.removeItem("pending_fcm_token");
                    }
                }
            }, 10000);

            return () => {
                clearTimeout(pushTimer);
                clearInterval(syncInterval);
            };
        }
    }, []);

    const initializePushNotifications = async () => {
        try {
            let permStatus = await PushNotifications.checkPermissions();
            if (permStatus.receive === "prompt" || (permStatus.receive as any) === "default") {
                permStatus = await PushNotifications.requestPermissions();
            }

            if (permStatus.receive === "granted") {
                await PushNotifications.register();
                await PushNotifications.removeAllListeners();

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

                PushNotifications.addListener("pushNotificationReceived", (notification) => {
                    console.log("Push received:", notification);
                });

                PushNotifications.addListener("pushNotificationActionPerformed", (notification) => {
                    const data = notification.notification.data;
                    if (data && data.url) window.location.href = data.url;
                });
            }
        } catch (e) {
            console.error("Push Init Error:", e);
        }
    };

    return null;
}
