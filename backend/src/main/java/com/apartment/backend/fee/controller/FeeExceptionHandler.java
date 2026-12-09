package com.apartment.backend.fee.controller;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;
import java.util.Map;
@RestControllerAdvice(assignableTypes={FeeController.class,ApartmentFeeController.class})
public class FeeExceptionHandler {
 @ExceptionHandler(ResponseStatusException.class)
 public ResponseEntity<Map<String,String>> handle(ResponseStatusException e) {
   return ResponseEntity.status(e.getStatusCode()).body(Map.of("message",e.getReason()==null?"Lỗi xử lý":e.getReason()));
 }
 @ExceptionHandler(DataIntegrityViolationException.class)
 public ResponseEntity<Map<String,String>> conflict(DataIntegrityViolationException e) {
   return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message","Dữ liệu trùng hoặc không phù hợp ràng buộc database"));
 }
}
