package com.spacecityx.findmywebview;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Encrypts and stores Apple ID credentials locally using Android Keystore AES-256-GCM.
 */
public final class SecureCredentialStore {

    private static final String PREFS_NAME = "findmy_secure_prefs";
    private static final String KEY_ALIAS = "com.spacecityx.findmyapple.credkey";
    private static final String ANDROID_KEYSTORE = "AndroidKeyStore";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int GCM_TAG_BITS = 128;

    private static final String PREF_EMAIL = "enc_email";
    private static final String PREF_PASSWORD = "enc_password";
    private static final String PREF_AUTO_LAUNCH = "auto_launch";

    private SecureCredentialStore() {}

    public static final class StoredCredentials {
        public final String email;
        public final String password;
        public final boolean autoLaunch;
        public final boolean hasSaved;

        public StoredCredentials(String email, String password, boolean autoLaunch, boolean hasSaved) {
            this.email = email;
            this.password = password;
            this.autoLaunch = autoLaunch;
            this.hasSaved = hasSaved;
        }
    }

    public static void save(Context context, String email, String password, boolean autoLaunch) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        editor.putString(PREF_EMAIL, encrypt(email == null ? "" : email));
        editor.putString(PREF_PASSWORD, encrypt(password == null ? "" : password));
        editor.putBoolean(PREF_AUTO_LAUNCH, autoLaunch);
        editor.apply();
    }

    public static StoredCredentials load(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String encEmail = prefs.getString(PREF_EMAIL, null);
        String encPass = prefs.getString(PREF_PASSWORD, null);
        boolean autoLaunch = prefs.getBoolean(PREF_AUTO_LAUNCH, false);

        if (encEmail == null || encEmail.isEmpty()) {
            return new StoredCredentials("", "", false, false);
        }

        String email = decrypt(encEmail);
        String password = encPass == null ? "" : decrypt(encPass);
        boolean hasSaved = !email.isEmpty();
        return new StoredCredentials(email, password, autoLaunch, hasSaved);
    }

    public static void clear(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().clear().apply();
    }

    private static SecretKey getOrCreateKey() throws Exception {
        KeyStore keyStore = KeyStore.getInstance(ANDROID_KEYSTORE);
        keyStore.load(null);

        if (keyStore.containsAlias(KEY_ALIAS)) {
            KeyStore.Entry entry = keyStore.getEntry(KEY_ALIAS, null);
            if (entry instanceof KeyStore.SecretKeyEntry) {
                return ((KeyStore.SecretKeyEntry) entry).getSecretKey();
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            KeyGenerator keyGenerator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE);
            KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build();
            keyGenerator.init(spec);
            return keyGenerator.generateKey();
        }
        return null;
    }

    private static String encrypt(String plaintext) {
        if (plaintext == null || plaintext.isEmpty()) {
            return "";
        }
        try {
            SecretKey key = getOrCreateKey();
            if (key == null) {
                return "raw:" + Base64.encodeToString(plaintext.getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
            }
            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(Cipher.ENCRYPT_MODE, key);
            byte[] iv = cipher.getIV();
            byte[] encrypted = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
            return "gcm:"
                + Base64.encodeToString(iv, Base64.NO_WRAP)
                + ":"
                + Base64.encodeToString(encrypted, Base64.NO_WRAP);
        } catch (Exception e) {
            return "raw:" + Base64.encodeToString(plaintext.getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP);
        }
    }

    private static String decrypt(String payload) {
        if (payload == null || payload.isEmpty()) {
            return "";
        }
        try {
            if (payload.startsWith("gcm:")) {
                String[] parts = payload.split(":", 3);
                if (parts.length != 3) {
                    return "";
                }
                SecretKey key = getOrCreateKey();
                if (key == null) {
                    return "";
                }
                byte[] iv = Base64.decode(parts[1], Base64.NO_WRAP);
                byte[] ciphertext = Base64.decode(parts[2], Base64.NO_WRAP);
                Cipher cipher = Cipher.getInstance(TRANSFORMATION);
                cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(GCM_TAG_BITS, iv));
                byte[] decoded = cipher.doFinal(ciphertext);
                return new String(decoded, StandardCharsets.UTF_8);
            }
            if (payload.startsWith("raw:")) {
                byte[] decoded = Base64.decode(payload.substring(4), Base64.NO_WRAP);
                return new String(decoded, StandardCharsets.UTF_8);
            }
            return "";
        } catch (Exception e) {
            return "";
        }
    }
}
