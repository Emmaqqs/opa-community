"use client";

import { useEffect, useRef } from "react";
import { PushNotifications } from "@capacitor/push-notifications";
import { Capacitor } from "@capacitor/core";
import { supabase } from "@/lib/supabase/client";
import { authService } from "@/lib/auth";

/**
 * PushManager handles the registration and synchronization of FCM tokens
 * for native Android and iOS devices.
 */
export default function PushManager() {
    const initialized = useRef(false);

    useEffect(() => {
        // Prevent double-initialization in Strict Mode
        if (initialized.current) return;

        const isNative = Capacitor.isNativePlatform();
        console.log("PushManager Init. Platform:", Capacitor.getPlatform(), "isNative:", isNative);

        if (isNative) {
            initialized.current = true;

            // Wait for native bridge stability
            const timer = setTimeout(() => {
                initializePush();
                setupShareTarget();
            }, 2000);

            // Interval to sync token once user logs in (if they were guests initially)
            const syncInterval = setInterval(async () => {
                const pendingToken = localStorage.getItem("pending_fcm_token");
                if (!pendingToken) {
                    // No pending token, we can stop the interval if needed or keep it for future-proofing
                    // For now, let's just skip if nothing to sync
                    return;
                }

                const user = await authService.getUser();
                if (user?.id) {
                    console.log("Syncing pending token for user:", user.id);
                    const { error } = await supabase.from("user_devices").upsert(
                        {
                            user_id: user.id,
                            fcm_token: pendingToken,
                            platform: Capacitor.getPlatform(),
                            last_active_at: new Date().toISOString()
                        },
                        { onConflict: 'fcm_token' }
                    );

                    if (!error) {
                        console.log("Successfully synced pending token.");
                        localStorage.removeItem("pending_fcm_token");
                    } else {
                        console.error("Failed to sync pending token:", error.message);
                    }
                }
            }, 10000); // Check every 10s

            return () => {
                clearTimeout(timer);
                clearInterval(syncInterval);
            };
        }
    }, []);

    const initializePush = async () => {
        try {
            console.log("Requesting Push Permissions...");
            let permStatus = await PushNotifications.checkPermissions();

            if (permStatus.receive === "prompt" || (permStatus.receive as any) === "default") {
                permStatus = await PushNotifications.requestPermissions();
            }

            if (permStatus.receive !== "granted") {
                console.warn("Push permissions NOT granted:", permStatus.receive);
                return;
            }

            console.log("Push permissions GRANTED. Registering...");
            await PushNotifications.register();

            // Clear previous listeners to avoid duplicates
            await PushNotifications.removeAllListeners();

            // Handle successful registration
            await PushNotifications.addListener("registration", async (token) => {
                console.log("FCM Token registered:", token.value);

                const user = await authService.getUser();
                if (user?.id) {
                    const { error } = await supabase.from("user_devices").upsert(
                        {
                            user_id: user.id,
                            fcm_token: token.value,
                            platform: Capacitor.getPlatform(),
                            last_active_at: new Date().toISOString()
                        },
                        { onConflict: 'fcm_token' }
                    );
                    if (error) console.error("Error saving token to DB:", error.message);
                    else console.log("Token synchronized with database.");
                } else {
                    console.log("User not logged in. Saving token to localStorage for later sync.");
                    localStorage.setItem("pending_fcm_token", token.value);
                }
            });

            // Handle registration errors
            await PushNotifications.addListener("registrationError", (err) => {
                console.error("FCM Registration Error:", err.error);
            });

            // Handle incoming notifications
            await PushNotifications.addListener("pushNotificationReceived", (notification) => {
                console.log("Notification received in foreground:", notification);
            });

            // Handle action (tap) on notification
            await PushNotifications.addListener("pushNotificationActionPerformed", (notification) => {
                console.log("Notification action performed:", notification.actionId);
                const data = notification.notification.data;
                if (data && data.url) {
                    window.location.href = data.url;
                }
            });

        } catch (e) {
            console.error("Error in initializePush:", e);
        }
    };

    const setupShareTarget = () => {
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
        }).catch(err => console.error("Error loading ShareTarget plugin:", err));
    };

    return null;
}
