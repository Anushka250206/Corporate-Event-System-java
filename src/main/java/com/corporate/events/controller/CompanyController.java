package com.corporate.events.controller;

import com.corporate.events.dto.*;
import com.corporate.events.service.CompanyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CompanyController {
    private final CompanyService companyService;

    @GetMapping("/companies")
    public ResponseEntity<List<CompanyDto>> companies() {
        return ResponseEntity.ok(companyService.getAllCompanies());
    }

    @PostMapping("/companies")
    public ResponseEntity<CompanyDto> createCompany(@RequestBody CompanyDto dto) {
        return ResponseEntity.ok(companyService.createCompany(dto));
    }

    @GetMapping("/companies/{id}/departments")
    public ResponseEntity<List<DepartmentDto>> departments(@PathVariable Long id) {
        return ResponseEntity.ok(companyService.getDepartmentsByCompany(id));
    }

    @PostMapping("/companies/{id}/departments")
    public ResponseEntity<DepartmentDto> createDepartment(@PathVariable Long id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(companyService.createDepartment(id, body.get("name")));
    }
}
