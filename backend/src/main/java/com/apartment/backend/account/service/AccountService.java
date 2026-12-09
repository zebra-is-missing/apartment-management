
package com.apartment.backend.account.service;

import com.apartment.backend.account.dto.AccountManagementDtos.PasswordRequest;
import com.apartment.backend.account.dto.AccountManagementDtos.ProfileRequest;
import com.apartment.backend.account.dto.LoginRequest;
import com.apartment.backend.account.dto.RegisterRequest;
import com.apartment.backend.account.entity.Account;
import com.apartment.backend.account.repository.AccountRepository;
import com.apartment.backend.account.security.RoleConstants;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.Locale;

@Service
public class AccountService {

    private final AccountRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final String adminSetupCode;

    public AccountService(
            AccountRepository repository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.setup-code:}") String adminSetupCode) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.adminSetupCode = adminSetupCode;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Account register(RegisterRequest request) {
        if (RoleConstants.ADMIN.equals(requestedRole(request))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Tài khoản Ban quản trị phải được cấp quyền bởi Ban quản trị hiện tại.");
        }
        String code = request.getSetupCode();
        if (code == null || code.isBlank()) {
            return create(request, RoleConstants.COLLECTOR, "PENDING");
        }
        verifySetupCode(code);
        Account account = create(request, RoleConstants.COLLECTOR, "PENDING");
        return grantFirstAdmin(account.getId());
    }

    @Transactional
    public Account createManaged(Long actorId, RegisterRequest request) {
        requireAdmin(repository.lockAccounts(List.of(actorId)), actorId);
        return create(request, requestedRole(request), "ACTIVE");
    }

    private Account create(RegisterRequest request, String role, String status) {

        String username = request.getUsername()
                .trim().toLowerCase(Locale.ROOT);

        String email = request.getEmail()
                .trim().toLowerCase(Locale.ROOT);

        if (repository.existsByUsername(username)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Tên đăng nhập đã tồn tại"
            );
        }

        if (repository.existsByEmail(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email đã tồn tại"
            );
        }

        Account account = new Account();

        account.setUsername(username);
        account.setEmail(email);
        account.setPasswordHash(
                encodePassword(request.getPassword())
        );
        account.setFullName(request.getFullName().trim());
        account.setPhone(request.getPhone());

        account.setRole(RoleConstants.storedRole(role));
        account.setStatus(status);
        return save(account);
    }

    private Account save(Account account) {
        try {
            return repository.saveAndFlush(account);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Username hoặc email đã được sử dụng",
                    ex
            );
        }
    }

    private String requestedRole(RegisterRequest request) {
        return request.getRole() == null || request.getRole().isBlank()
                ? RoleConstants.COLLECTOR : RoleConstants.parseSelectableRole(request.getRole());
    }

    private String encodePassword(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mật khẩu tối đa 72 byte UTF-8.");
        }
        return passwordEncoder.encode(password);
    }

    public boolean isAdminSetupAvailable() {
        return adminSetupCode.length() >= 24 && !repository.existsByRole(RoleConstants.VERIFIED_ADMIN);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Account setupFirstAdmin(Long accountId, String code) {
        verifySetupCode(code);
        return grantFirstAdmin(accountId);
    }

    private void verifySetupCode(String code) {
        if (adminSetupCode.length() < 24 || !MessageDigest.isEqual(
                adminSetupCode.getBytes(StandardCharsets.UTF_8), code.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Mã thiết lập không hợp lệ hoặc chưa được bật.");
        }

    }

    private Account grantFirstAdmin(Long accountId) {
        // A common row serializes the first grant even when different accounts submit together.
        repository.findFirstByOrderByIdAsc()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cần đăng ký tài khoản trước."));
        if (repository.existsByRole(RoleConstants.VERIFIED_ADMIN)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Hệ thống đã có Ban quản trị.");
        }

        Account account = findLocked(repository.lockAccounts(List.of(accountId)), accountId);
        if (!List.of("ACTIVE", "PENDING").contains(account.getStatus())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa.");
        }
        account.setRole(RoleConstants.VERIFIED_ADMIN);
        account.setStatus("ACTIVE");
        return save(account);
    }

    public List<Account> listAccounts() {
        return repository.findAll(Sort.by("username"));
    }

    @Transactional
    public Account updateProfile(Long id, ProfileRequest request) {
        Account account = findLocked(repository.lockAccounts(List.of(id)), id);
        String username = request.username().trim().toLowerCase(Locale.ROOT);
        if (username.length() < 3) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên đăng nhập phải có ít nhất 3 ký tự.");
        }
        account.setUsername(username);
        account.setEmail(request.email().trim().toLowerCase(Locale.ROOT));
        account.setFullName(request.fullName().trim());
        account.setPhone(request.phone() == null ? null : request.phone().trim());
        return save(account);
    }

    @Transactional
    public Account changePassword(Long id, PasswordRequest request) {
        Account account = findLocked(repository.lockAccounts(List.of(id)), id);
        if (request.currentPassword().getBytes(StandardCharsets.UTF_8).length > 72
                || !passwordEncoder.matches(request.currentPassword(), account.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mật khẩu hiện tại không đúng.");
        }
        account.setPasswordHash(encodePassword(request.newPassword()));
        return save(account);
    }

    @Transactional
    public Account updateRole(Long actorId, Long targetId, String role) {
        if (actorId.equals(targetId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bạn không thể tự đổi vai trò của mình.");
        }
        var locked = repository.lockAccounts(List.of(actorId, targetId));
        requireAdmin(locked, actorId);
        Account target = findLocked(locked, targetId);
        if (!"ACTIVE".equals(target.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Chỉ phân quyền cho tài khoản đang hoạt động.");
        }
        target.setRole(RoleConstants.storedRole(RoleConstants.parseSelectableRole(role)));
        return save(target);
    }

    @Transactional
    public Account updateStatus(Long actorId, Long targetId, String status) {
        if (actorId.equals(targetId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bạn không thể tự đổi trạng thái tài khoản.");
        }
        var locked = repository.lockAccounts(List.of(actorId, targetId));
        requireAdmin(locked, actorId);
        Account target = findLocked(locked, targetId);
        if (status.equals(target.getStatus()) && List.of("ACTIVE", "LOCKED").contains(status)) {
            return target;
        }
        if (!("ACTIVE".equals(status) && "PENDING".equals(target.getStatus()))
                && !("LOCKED".equals(status) && List.of("ACTIVE", "PENDING").contains(target.getStatus()))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Không thể chuyển sang trạng thái này.");
        }
        target.setStatus(status);
        return save(target);
    }

    private Account findLocked(List<Account> accounts, Long id) {
        return accounts.stream().filter(account -> account.getId().equals(id)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản"));
    }

    private void requireAdmin(List<Account> locked, Long actorId) {
        Account actor = findLocked(locked, actorId);
        if (!"ACTIVE".equals(actor.getStatus()) || !RoleConstants.ADMIN.equals(RoleConstants.normalize(actor.getRole()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ Ban quản trị được cấp quyền tài khoản.");
        }
    }

    // Kiểm tra thông tin đăng nhập
    public Account login(LoginRequest request) {

        String username = request.getUsername()
                .trim().toLowerCase(Locale.ROOT);

        Account account = repository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Tên đăng nhập hoặc mật khẩu không đúng"
                ));

        if (request.getPassword().getBytes(StandardCharsets.UTF_8).length > 72
                || !passwordEncoder.matches(request.getPassword(), account.getPasswordHash())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Tên đăng nhập hoặc mật khẩu không đúng"
            );
        }

        if (!"ACTIVE".equals(account.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "PENDING".equals(account.getStatus())
                            ? "Tài khoản đang chờ Ban quản trị duyệt."
                            : "Tài khoản đã bị khóa."
            );
        }

        String accountRole = RoleConstants.normalize(account.getRole());
        if (request.getRole() != null && !request.getRole().isBlank()) {
            String requestedRole = RoleConstants.parseSelectableRole(request.getRole());
            if (!accountRole.equals(requestedRole)) {
                String message = RoleConstants.ADMIN.equals(accountRole)
                        ? "Tài khoản này thuộc Ban quản trị. Vui lòng chọn vai trò Ban quản trị để đăng nhập."
                        : "Tài khoản này thuộc Người thu tiền. Vui lòng chọn vai trò Người thu tiền để đăng nhập.";
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, message);
            }
        }

        return account;
    }

    public Account getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy tài khoản"
                ));
    }
}
