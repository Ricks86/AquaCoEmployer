package com.example.demo.repositories;

import com.example.demo.Model.Oferta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OfertaRepository extends JpaRepository<Oferta, Long> {
    List<Oferta> findAllByOrderByIdDesc();
    List<Oferta> findByEstadoIgnoreCaseOrderByIdDesc(String estado);
}
