package com.shivanitech.jobportal.security;

import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    @Autowired
    private UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        String normalized = username != null ? username.trim() : "";
        User user = userRepository.findFirstByEmailIgnoreCase(normalized)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + normalized));
        return new CustomUserDetails(user);
    }
}
