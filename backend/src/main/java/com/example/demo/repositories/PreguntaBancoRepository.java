package com.example.demo.repositories;

import com.example.demo.Model.PreguntaBanco;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PreguntaBancoRepository extends JpaRepository<PreguntaBanco, UUID> {

    List<PreguntaBanco> findByCargoId(Long cargoId);

    List<PreguntaBanco> findByEsGeneralTrue();

    @Query("SELECT p FROM PreguntaBanco p WHERE p.cargo.id = :cargoId OR p.esGeneral = true ORDER BY p.esGeneral DESC")
    List<PreguntaBanco> findByCargoIdOrEsGeneralTrue(@Param("cargoId") Long cargoId);
}
