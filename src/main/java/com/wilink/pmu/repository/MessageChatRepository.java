package com.wilink.pmu.repository;

import com.wilink.pmu.entity.MessageChat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageChatRepository extends JpaRepository<MessageChat, Long> {
    List<MessageChat> findByGroupeIdOrderByCreatedAtAsc(Long groupeId);
}
