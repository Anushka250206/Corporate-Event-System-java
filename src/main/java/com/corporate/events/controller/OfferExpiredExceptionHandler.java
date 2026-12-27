package com.corporate.events.controller;

import com.corporate.events.service.OfferExpiredException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class OfferExpiredExceptionHandler {

    @ExceptionHandler(OfferExpiredException.class)
    public ResponseEntity<Map<String, String>> handleExpired(
            OfferExpiredException ex) {

        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message", ex.getMessage()));
    }
}
