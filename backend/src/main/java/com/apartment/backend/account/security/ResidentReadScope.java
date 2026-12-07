package com.apartment.backend.account.security;

import com.apartment.backend.resident.controller.ResidentController;
import com.apartment.backend.resident.dto.ResidentDtos.ResidentResponse;
import org.springframework.core.MethodParameter;
import org.springframework.http.MediaType;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseBodyAdvice;

import java.util.List;

@RestControllerAdvice(assignableTypes = ResidentController.class)
public class ResidentReadScope implements ResponseBodyAdvice<Object> {
    @Override
    public boolean supports(MethodParameter returnType, Class<? extends HttpMessageConverter<?>> converter) {
        return true;
    }

    @Override
    public Object beforeBodyWrite(Object body, MethodParameter returnType, MediaType contentType,
                                  Class<? extends HttpMessageConverter<?>> converter,
                                  ServerHttpRequest request, ServerHttpResponse response) {
        if (!(request instanceof ServletServerHttpRequest servletRequest)
                || !(servletRequest.getServletRequest().getAttribute(AuthInterceptor.AUTH_PRINCIPAL_ATTR)
                     instanceof AuthPrincipal principal) || principal.isAdmin()) {
            return body;
        }

        if (body instanceof ResidentResponse resident) return limited(resident);
        if (body instanceof List<?> rows) {
            return rows.stream().map(row -> row instanceof ResidentResponse resident ? limited(resident) : row).toList();
        }
        return body;
    }

    private ResidentResponse limited(ResidentResponse resident) {
        return new ResidentResponse(resident.id(), resident.fullName(), null, null, null, null, null,
                resident.apartments(), resident.apartmentId(), resident.apartmentNumber(),
                resident.isHeadOfHousehold(), resident.relationshipToHead(), resident.moveInDate(),
                resident.moveOutDate(), resident.residencyStatus());
    }
}
