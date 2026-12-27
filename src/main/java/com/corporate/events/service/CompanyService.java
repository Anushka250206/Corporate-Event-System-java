package com.corporate.events.service;

import com.corporate.events.dto.CompanyDto;
import com.corporate.events.dto.DepartmentDto;
import com.corporate.events.entity.Company;
import com.corporate.events.entity.Department;
import com.corporate.events.repository.CompanyRepository;
import com.corporate.events.repository.DepartmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CompanyService {

    private final CompanyRepository companyRepository;
    private final DepartmentRepository departmentRepository;

    public List<CompanyDto> getAllCompanies() {
        return companyRepository.findAll().stream()
                .map(this::toCompanyDto)
                .toList();
    }

    @Transactional
    public CompanyDto createCompany(CompanyDto dto) {
        if (dto.getName() == null || dto.getName().isBlank()) {
            throw new IllegalArgumentException("Company name is required");
        }

        if (companyRepository.existsByName(dto.getName())) {
            throw new IllegalArgumentException("Company already exists");
        }

        Company company = Company.builder()
                .name(dto.getName())
                .address(dto.getAddress())
                .industry(dto.getIndustry())
                .build();

        return toCompanyDto(companyRepository.save(company));
    }

    public List<DepartmentDto> getDepartmentsByCompany(Long companyId) {
        if (!companyRepository.existsById(companyId)) {
            throw new IllegalArgumentException("Company not found");
        }

        return departmentRepository.findByCompanyId(companyId)
                .stream()
                .map(this::toDepartmentDto)
                .toList();
    }

    @Transactional
    public DepartmentDto createDepartment(Long companyId, String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Department name is required");
        }

        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new IllegalArgumentException("Company not found"));

        Department department = Department.builder()
                .name(name)
                .company(company)
                .build();

        return toDepartmentDto(departmentRepository.save(department));
    }

    private CompanyDto toCompanyDto(Company company) {
        return CompanyDto.builder()
                .id(company.getId())
                .name(company.getName())
                .address(company.getAddress())
                .industry(company.getIndustry())
                .build();
    }

    private DepartmentDto toDepartmentDto(Department department) {
        return DepartmentDto.builder()
                .id(department.getId())
                .name(department.getName())
                .companyId(department.getCompany().getId())
                .build();
    }
}