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

        if (Capacitor.isNativePlatform()) {
            const setupWithRetry = async () => {
                try {
                    await setupPushNotifications();
                } catch (e) {
                    console.error("Initial push setup failed, retrying in 3s...", e);
                    setTimeout(setupPushNotifications, 3000);
                }
            };

            setTimeout(setupWithRetry, 2000);

            // Share Target Listener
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

            // Pending token sync interval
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
                            clearInterval(tokenInterval);
                        }
                    }
                } else {
                    clearInterval(tokenInterval);
                }
            }, 5000);
        }
    }, []);

    const setupPushNotifications = async () => {
        try {
            console.log("Starting setupPushNotifications flow");

            const permStatus = await PushNotifications.checkPermissions();
            console.log("Current status:", JSON.stringify(permStatus));

            let finalStatus = permStatus.receive;

            if (finalStatus === "prompt" || (finalStatus as any) === "default") {
                const requestResult = await PushNotifications.requestPermissions();
                finalStatus = requestResult.receive;
                console.log("Status after request:", finalStatus);
            }

            if (finalStatus !== "granted") {
                return;
            }

            await PushNotifications.register();

            // Listeners
            PushNotifications.removeAllListeners();

            PushNotifications.addListener("registration", async (token) => {
                const user = await authService.getUser();
                if (user?.id) {
                    const { error } = await supabase
                        .from("user_devices")
                        .upsert({
                            user_id: user.id,
                            fcm_token: token.value,
                            platform: Capacitor.getPlatform(),
                            last_active_at: new Date().toISOString()
                        }, { onConflict: 'fcm_token' });

                    if (error) console.error("DB Error:", error.message);
                } else {
                    localStorage.setItem("pending_fcm_token", token.value);
                }
            });

            PushNotifications.addListener("registrationError", (error: any) => {
                toast.error("FCM Error: " + error?.message);
            });

            PushNotifications.addListener("pushNotificationReceived", (notification) => {
                console.log("Push received:", notification);
            });

            PushNotifications.addListener("pushNotificationActionPerformed", (notification) => {
                const data = notification.notification.data;
                if (data && data.url) window.location.href = data.url;
            });

        } catch (error) {
            console.error("Setup error:", error);
            toast.error("Error al configurar notificaciones.");
        }
    };

    return null;
}
