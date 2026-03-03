"use client";

import { useEffect } from "react";
import { PushNotifications } from "@capacitor/push-notifications";
import { Capacitor } from "@capacitor/core";
import { supabase } from "@/lib/supabase/client";
import { authService } from "@/lib/auth";
import toast from "react-hot-toast";

export default function PushManager() {
    useEffect(() => {
        console.log("PushManager Mounted. isNative:", Capacitor.isNativePlatform());

        // Only run on a native Android/iOS device
        if (Capacitor.isNativePlatform()) {
            console.log("Setting up Native Listeners...");
            // Usamos un ligero retraso
            setTimeout(() => {
                setupPushNotifications();
            }, 500);

            // Share Target Listener (Android Intent ACTION_SEND)
            import("@capgo/capacitor-share-target").then((mod: any) => {
                const target = mod.ShareTarget || mod.CapacitorShareTarget;
                if (target) {
                    target.addListener("appShareTargetReceived", (data: any) => {
                        const sharedText = data?.text || data?.url || "";
                        if (sharedText) {
                            window.location.href = `/create?intentInfo=${encodeURIComponent(sharedText)}`;
                        }
                    });
                }
            });

            // Reintentar guardado en caso de Login tardío
            const tokenInterval = setInterval(async () => {
                const pendingToken = localStorage.getItem("pending_fcm_token");
                if (pendingToken) {
                    const u = await authService.getUser();
                    if (u?.id) {
                        const { error } = await supabase.from("user_devices").upsert(
                            {
                                user_id: u.id,
                                fcm_token: pendingToken,
                                platform: Capacitor.getPlatform(),
                                last_active_at: new Date().toISOString()
                            },
                            { onConflict: 'fcm_token' }
                        );
                        if (!error) {
                            localStorage.removeItem("pending_fcm_token");
                            toast.success("📱 Push Token guardado post-login");
                            clearInterval(tokenInterval);
                        }
                    }
                } else {
                    clearInterval(tokenInterval);
                }
            }, 5000); // Check every 5s while mounted
        }
    }, []);

    const setupPushNotifications = async () => {
        try {
            // Check current permission state
            let permStatus = await PushNotifications.checkPermissions();

            if (permStatus.receive === "prompt") {
                permStatus = await PushNotifications.requestPermissions();
            }

            if (permStatus.receive !== "granted") {
                toast.error("Push Permiso denegado por dispositivo.");
                return;
            }

            // Register with Apple / Google to receive push via APNS/FCM
            await PushNotifications.register();

            // On success, we should be able to receive notifications
            PushNotifications.addListener("registration", async (token) => {
                toast.success("Push Token Creado. Guardando...");

                // Save token to Supabase devices table
                const user = await authService.getUser();
                if (user?.id) {
                    const { error } = await supabase
                        .from("user_devices")
                        .upsert(
                            {
                                user_id: user.id,
                                fcm_token: token.value,
                                platform: Capacitor.getPlatform(),
                                last_active_at: new Date().toISOString()
                            },
                            { onConflict: 'fcm_token' }
                        );
                    if (error) {
                        console.error("DB Guardado Falló: " + error.message);
                    } else {
                        console.log("📱 Push Token Sincronizado");
                    }
                } else {
                    console.log("🚨 Guest Mode: Token guardado localmente para login futuro.");
                    localStorage.setItem("pending_fcm_token", token.value);
                }
            });

            PushNotifications.addListener("registrationError", (error: any) => {
                toast.error("Push FCM Falló: " + error?.message?.substring(0, 30));
            });

            PushNotifications.addListener("pushNotificationReceived", (notification) => {
                console.log("Push received: " + JSON.stringify(notification));
                // Here we could trigger a local layout Toast or refresh feed if we want
            });

            PushNotifications.addListener("pushNotificationActionPerformed", (notification) => {
                console.log("Push action performed: " + JSON.stringify(notification));
                // Deep link handling from Push tap
                const data = notification.notification.data;
                if (data && data.url) {
                    window.location.href = data.url;
                }
            });

        } catch (error) {
            console.error("Error setting up push notifications:", error);
        }
    };

    return null; // Logic-only component
}
