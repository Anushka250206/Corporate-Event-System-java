package com.corporate.events;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@org.springframework.scheduling.annotation.EnableScheduling
public class CorporateEventsApplication {
    public static void main(String[] args) {
        SpringApplication.run(CorporateEventsApplication.class, args);
    }
}
