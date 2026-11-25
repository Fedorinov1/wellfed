package com.wellfed.scheduling;

import com.wellfed.services.ReservationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReservationScheduler {

    private final ReservationService reservationService;

    @Scheduled(fixedRate = 60000)
    public void annulerReservationsExpirees() {
        int nombre = reservationService.annulerReservationsExpirees();
        if (nombre > 0) {
            log.info("{} réservation(s) expirée(s) annulée(s) automatiquement", nombre);
        }
    }
}