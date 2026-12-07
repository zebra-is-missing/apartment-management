package com.apartment.backend.account.security;

import com.apartment.backend.account.entity.Account;
import com.apartment.backend.account.repository.AccountRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;

@Service
public class AuthTokenService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private final byte[] secretBytes;
    private final long expirationSeconds;
    private final AccountRepository accounts;

    public AuthTokenService(
            @Value("${app.auth.secret:}") String secret,
            @Value("${app.auth.expiration-seconds:86400}") long expirationSeconds,
            AccountRepository accounts
    ) {
        this.secretBytes = secret.isBlank()
                ? new SecureRandom().generateSeed(32) : secret.getBytes(StandardCharsets.UTF_8);
        this.expirationSeconds = expirationSeconds;
        this.accounts = accounts;
    }

    public String createToken(Account account) {
        long expiresAt = Instant.now().getEpochSecond() + expirationSeconds;
        String payload = account.getId() + "|" + expiresAt + "|" + credentialStamp(account);
        String encodedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        String signature = sign(encodedPayload);
        return encodedPayload + "." + signature;
    }

    public Optional<AuthPrincipal> parseToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        String[] parts = token.split("\\.");
        if (parts.length != 2) {
            return Optional.empty();
        }
        String encodedPayload = parts[0];
        String providedSig = parts[1];
        String expectedSig = sign(encodedPayload);
        if (!MessageDigest.isEqual(
                providedSig.getBytes(StandardCharsets.UTF_8),
                expectedSig.getBytes(StandardCharsets.UTF_8))) {
            return Optional.empty();
        }

        try {
            String payload = new String(Base64.getUrlDecoder().decode(encodedPayload), StandardCharsets.UTF_8);
            String[] fields = payload.split("\\|", -1);
            if (fields.length != 3) {
                return Optional.empty();
            }
            Long userId = Long.parseLong(fields[0]);
            long expiresAt = Long.parseLong(fields[1]);
            if (Instant.now().getEpochSecond() > expiresAt) {
                return Optional.empty();
            }
            return accounts.findById(userId)
                    .filter(account -> "ACTIVE".equals(account.getStatus()))
                    .filter(account -> MessageDigest.isEqual(
                            fields[2].getBytes(StandardCharsets.UTF_8),
                            credentialStamp(account).getBytes(StandardCharsets.UTF_8)))
                    .map(account -> new AuthPrincipal(account.getId(), account.getUsername(),
                            RoleConstants.normalize(account.getRole())));
        } catch (IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    private String credentialStamp(Account account) {
        return sign("credentials|" + account.getId() + "|" + account.getPasswordHash() + "|"
                + RoleConstants.normalize(account.getRole()) + "|" + account.getUsername());
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALGORITHM));
            byte[] rawHmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(rawHmac);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to sign auth token", ex);
        }
    }
}
