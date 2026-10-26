package com.example.demo.repositories;

import com.example.demo.Model.RespuestaEntrevista;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RespuestaEntrevistaRepository extends JpaRepository<RespuestaEntrevista, UUID> {

    List<RespuestaEntrevista> findByEntrevistaId(Long entrevistaId);

    List<RespuestaEntrevista> findByEntrevistaIdOrderByIdAsc(Long entrevistaId);
}
