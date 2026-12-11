package com.apartment.backend.payment.reporting;

import com.apartment.backend.account.security.AuthPrincipal;
import com.apartment.backend.common.exception.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(FeeCorrectionController.class)
@Import(GlobalExceptionHandler.class)
@TestPropertySource(properties = "app.auth.enabled=false")
class FeeCorrectionControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean FeeCorrectionService service;

    private ResultActions send(String path, String json, String role) throws Exception {
        return mvc.perform(post(path).requestAttr("authPrincipal", new AuthPrincipal(7L, "fixture", role))
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test void deleteDoesNotRequireRefundField() throws Exception {
        send("/api/apartment-fees/3/delete", "{\"reason\":\"Wrong charge\",\"deleteConfirmed\":true}", "ADMIN")
                .andExpect(status().isNoContent());
        verify(service).deleteCharge(3L, "Wrong charge", 7L);
    }

    @Test void missingDeleteConfirmationReturnsBusinessMessage() throws Exception {
        send("/api/apartment-fees/3/delete", "{\"reason\":\"Wrong charge\"}", "ADMIN")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Cần xác nhận xóa khoản thu."));
        verifyNoInteractions(service);
    }

    @Test void cancellationRequiresActualRefundConfirmation() throws Exception {
        for (String json : new String[]{"{\"reason\":\"Wrong receipt\"}",
                "{\"reason\":\"Wrong receipt\",\"refundConfirmed\":false}",
                "{\"reason\":\"Wrong receipt\",\"refundConfirmed\":null}"}) {
            send("/api/payments/4/cancel", json, "ADMIN").andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Cần xác nhận đã hoàn tiền trước khi hủy phiếu."));
        }
        verifyNoInteractions(service);
    }

    @Test void cancelWithRefundConfirmation() throws Exception {
        send("/api/payments/4/cancel", "{\"reason\":\"Wrong receipt\",\"refundConfirmed\":true}", "ADMIN")
                .andExpect(status().isNoContent());
        verify(service).cancelPayment(4L, "Wrong receipt", true, 7L);
    }

    @Test void collectorCannotDeleteOrCancel() throws Exception {
        send("/api/apartment-fees/3/delete", "{\"reason\":\"Wrong charge\",\"deleteConfirmed\":true}", "COLLECTOR")
                .andExpect(status().isForbidden());
        send("/api/payments/4/cancel", "{\"reason\":\"Wrong receipt\",\"refundConfirmed\":true}", "COLLECTOR")
                .andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }
}
